import cron from "node-cron";
import { EventModel } from "../models/event.model.js";
import { UserModel } from "../models/user.model.js";
import { FCMService } from "../services/fcm.service.js";
import mongoose from "../config/db.js";

// Track các event đã gửi notification để tránh gửi trùng
// key: eventId_userId, value: minute timestamp (chỉ lưu trong memory, sẽ mất khi restart server)
const sentNotifications = new Map();
// Lock để đảm bảo job không chạy song song
let isProcessing = false;

export const startEventNotificationJob = () => {
  cron.schedule("* * * * *", async () => {
    // Đảm bảo chỉ có 1 instance của job chạy tại một thời điểm
    if (isProcessing) {
      return;
    }
    
    isProcessing = true;
    
    try {
      const now = new Date();
      const currentMinute = Math.floor(now.getTime() / (60 * 1000));
      
      // Clean up old entries (older than 60 minutes để tránh memory leak)
      for (const [key, sentMinute] of sentNotifications.entries()) {
        if (currentMinute - sentMinute > 60) {
          sentNotifications.delete(key);
        }
      }

      const User = mongoose.connection.models.User;
      if (!User) {
        return;
      }

      const users = await User.find({
        fcm_tokens: { $exists: true, $ne: [] },
      }).lean();

      if (users.length === 0) {
        return;
      }

      for (const user of users) {
        if (!user.fcm_tokens || user.fcm_tokens.length === 0) {
          continue;
        }

        try {
          const events = await EventModel.findAll(user._id.toString(), {
            upcoming_only: false,
          });

          const relevantEvents = events.filter((event) => {
            if (!event.target_at) {
              return false;
            }
            
            // Kiểm tra xem event đã được gửi notification chưa
            // Sử dụng key kết hợp eventId + user để tránh conflict giữa các user
            const notificationKey = `${event.id}_${user._id.toString()}`;
            const lastSentMinute = sentNotifications.get(notificationKey);
            
            // Nếu đã gửi trong vòng 60 phút thì bỏ qua (tránh gửi lại)
            if (lastSentMinute !== undefined && (currentMinute - lastSentMinute) < 60) {
              return false;
            }
            
            const targetAt = new Date(event.target_at);
            
            // So sánh năm, tháng, ngày, giờ, phút (không so sánh giây)
            const targetUtcYear = targetAt.getUTCFullYear();
            const targetUtcMonth = targetAt.getUTCMonth();
            const targetUtcDay = targetAt.getUTCDate();
            const targetUtcHour = targetAt.getUTCHours();
            const targetUtcMinute = targetAt.getUTCMinutes();
            
            const nowUtcYear = now.getUTCFullYear();
            const nowUtcMonth = now.getUTCMonth();
            const nowUtcDay = now.getUTCDate();
            const nowUtcHour = now.getUTCHours();
            const nowUtcMinute = now.getUTCMinutes();
            
            // Chỉ gửi notification khi thời gian event CHÍNH XÁC trong phút hiện tại
            // (không phải trong khoảng 1 phút như trước)
            const isExactMatch = 
              targetUtcYear === nowUtcYear &&
              targetUtcMonth === nowUtcMonth &&
              targetUtcDay === nowUtcDay &&
              targetUtcHour === nowUtcHour &&
              targetUtcMinute === nowUtcMinute;
            
            return isExactMatch;
          });

          if (relevantEvents.length === 0) {
            continue;
          }

          for (const event of relevantEvents) {
            if (!event.target_at) continue;
            
            // Kiểm tra lại một lần nữa trước khi gửi (double-check để tránh race condition)
            const notificationKey = `${event.id}_${user._id.toString()}`;
            const lastSentMinute = sentNotifications.get(notificationKey);
            if (lastSentMinute !== undefined && (currentMinute - lastSentMinute) < 60) {
              continue; // Đã gửi rồi, bỏ qua
            }
            
            const eventDate = new Date(event.target_at);
            const localYear = eventDate.getFullYear();
            const localMonth = eventDate.getMonth() + 1;
            const localDay = eventDate.getDate();
            const localHour = eventDate.getHours();
            const localMinute = eventDate.getMinutes();
            
            const timeString = `${localDay.toString().padStart(2, '0')}/${localMonth.toString().padStart(2, '0')}/${localYear} ${localHour.toString().padStart(2, '0')}:${localMinute.toString().padStart(2, '0')}`;
            
            let bodyMessage = `Thời gian: ${timeString}`;
            if (event.note && event.note.trim()) {
              bodyMessage += `\n${event.note}`;
            } else {
              bodyMessage += '\nSự kiện của bạn đã đến thời gian';
            }
            
            // Lọc và chỉ lấy token hợp lệ (loại bỏ duplicates và empty strings)
            const validTokens = (user.fcm_tokens || []).filter(token => token && token.trim().length > 0);
            const uniqueTokens = [...new Set(validTokens)];
            
            if (uniqueTokens.length === 0) {
              continue;
            }
            
            // Nếu user có nhiều tokens, tự động dọn dẹp và chỉ giữ lại token mới nhất
            // Điều này đảm bảo chỉ có 1 token active và chỉ gửi 1 notification
            if (uniqueTokens.length > 1) {
              const mostRecentToken = uniqueTokens[uniqueTokens.length - 1];
              await User.updateOne(
                { _id: user._id },
                { $set: { fcm_tokens: [mostRecentToken] } }
              );
            }
            
            // QUAN TRỌNG: CHỈ gửi đến 1 token duy nhất (token mới nhất)
            const tokenToSend = uniqueTokens[uniqueTokens.length - 1];
            
            // Đánh dấu đã gửi TRƯỚC KHI gửi để tránh race condition
            // Sử dụng key kết hợp eventId + userId để đảm bảo unique
            sentNotifications.set(notificationKey, currentMinute);
            
            // Sử dụng tag duy nhất cho mỗi event để FCM tự động replace notification cũ
            // Tag phải giống nhau cho tất cả notification của cùng 1 event
            const notificationTag = `event_${event.id}`;
            
            const result = await FCMService.sendToDevice(
              tokenToSend,
              event.title,
              bodyMessage,
              {
                type: "event",
                event_id: event.id,
                event_title: event.title,
                target_at: event.target_at,
                note: event.note || "",
                // Collapse key để FCM tự động gộp các notification giống nhau
                collapse_key: notificationTag,
                // Tag để FCM replace notification cũ (QUAN TRỌNG!)
                // Nếu có nhiều notification với cùng tag, FCM sẽ chỉ hiển thị notification mới nhất
                notification_tag: notificationTag,
              }
            );

            if (result.success) {
              // Notification đã được gửi thành công
              console.log(`[SUCCESS] Notification sent for event: "${event.title}" to user: ${user.email}`);
            } else {
              // Nếu gửi thất bại, xóa tracking để có thể thử lại
              sentNotifications.delete(notificationKey);
              
              // Nếu token invalid, xóa token đó
              if (result.error === "invalid_token") {
                await User.updateOne(
                  { _id: user._id },
                  { $pull: { fcm_tokens: tokenToSend } }
                );
                console.log(`[CLEANUP] Removed invalid token for user ${user.email}`);
              }
              
              console.error(`[ERROR] Failed to send notification for event: "${event.title}"`, result.error);
            }
          }
        } catch (userError) {
          console.error(`Error processing events for user ${user.email}:`, userError);
        }
      }
    } catch (error) {
      console.error("Error in event notification job:", error);
    } finally {
      // Đảm bảo unlock sau khi xong
      isProcessing = false;
    }
  });

  console.log("Event notification job started");
};
