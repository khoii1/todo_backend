import cron from "node-cron";
import { EventModel } from "../models/event.model.js";
import { UserModel } from "../models/user.model.js";
import { FCMService } from "../services/fcm.service.js";
import mongoose from "../config/db.js";

// Track các event đã gửi notification để tránh gửi trùng
const sentNotifications = new Map(); // key: eventId, value: minute timestamp

export const startEventNotificationJob = () => {
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();
      const currentMinute = Math.floor(now.getTime() / (60 * 1000));
      
      // Clean up old entries (older than 10 minutes)
      for (const [eventId, sentMinute] of sentNotifications.entries()) {
        if (currentMinute - sentMinute > 10) {
          sentNotifications.delete(eventId);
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
            
            const lastSentMinute = sentNotifications.get(event.id);
            if (lastSentMinute !== undefined && (currentMinute - lastSentMinute) < 10) {
              return false;
            }
            
            const targetAt = new Date(event.target_at);
            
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
            
            const isSameDate = 
              targetUtcYear === nowUtcYear &&
              targetUtcMonth === nowUtcMonth &&
              targetUtcDay === nowUtcDay;
            
            if (!isSameDate) {
              return false;
            }
            
            const targetTotalMinutes = targetUtcHour * 60 + targetUtcMinute;
            const nowTotalMinutes = nowUtcHour * 60 + nowUtcMinute;
            const oneMinuteAgoTotalMinutes = nowTotalMinutes - 1;
            
            return targetTotalMinutes >= oneMinuteAgoTotalMinutes && targetTotalMinutes <= nowTotalMinutes;
          });

          if (relevantEvents.length === 0) {
            continue;
          }

          for (const event of relevantEvents) {
            if (!event.target_at) continue;
            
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
            
            const result = await FCMService.sendToMultipleDevices(
              user.fcm_tokens,
              event.title,
              bodyMessage,
              {
                type: "event",
                event_id: event.id,
                event_title: event.title,
                target_at: event.target_at,
                note: event.note || "",
              }
            );

            if (result.success) {
              sentNotifications.set(event.id, currentMinute);
              console.log(`Sent notification for event: "${event.title}"`);

              if (result.invalidTokens && result.invalidTokens.length > 0) {
                await User.updateOne(
                  { _id: user._id },
                  { $pull: { fcm_tokens: { $in: result.invalidTokens } } }
                );
              }
            } else {
              console.error(`Failed to send notification for event: "${event.title}"`, result.error);
            }
          }
        } catch (userError) {
          console.error(`Error processing events for user ${user.email}:`, userError);
        }
      }
    } catch (error) {
      console.error("Error in event notification job:", error);
    }
  });

  console.log("Event notification job started");
};
