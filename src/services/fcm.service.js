import admin from "firebase-admin";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let initialized = false;

export const initializeFCM = async () => {
  if (initialized) {
    return;
  }

  try {
    if (process.env.FIREBASE_PROJECT_ID) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
        }),
      });
      initialized = true;
      console.log("Firebase Admin initialized (using env vars)");
    } else {
      try {
        const serviceAccountPath = path.join(
          __dirname,
          "../config/firebase-service-account.json"
        );
        const serviceAccount = await import(serviceAccountPath, {
          assert: { type: "json" },
        });
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount.default),
        });
        initialized = true;
        console.log("Firebase Admin initialized (using file)");
      } catch (fileError) {
        console.error("Error loading Firebase service account file:", fileError.message);
      }
    }
  } catch (error) {
    console.error("Error initializing Firebase Admin:", error.message);
  }
};

export const FCMService = {
  sendToDevice: async (fcmToken, title, body, data = {}) => {
    if (!initialized) {
      console.error("Firebase Admin not initialized");
      return { success: false, error: "Firebase not initialized" };
    }

    try {
      const message = {
        notification: {
          title: title,
          body: body,
        },
        data: {
          ...Object.keys(data).reduce((acc, key) => {
            acc[key] = String(data[key]);
            return acc;
          }, {}),
          click_action: "FLUTTER_NOTIFICATION_CLICK",
        },
        token: fcmToken,
        android: {
          priority: "high",
          notification: {
            sound: "default",
            channelId: "event_channel",
          },
        },
        apns: {
          payload: {
            aps: {
              sound: "default",
              badge: 1,
            },
          },
        },
      };

      const response = await admin.messaging().send(message);
      return { success: true, messageId: response };
    } catch (error) {
      console.error("Error sending message:", error.message);

      if (
        error.code === "messaging/invalid-registration-token" ||
        error.code === "messaging/registration-token-not-registered"
      ) {
        return {
          success: false,
          error: "invalid_token",
          details: error.message,
        };
      }

      return { success: false, error: error.message };
    }
  },

  sendToMultipleDevices: async (fcmTokens, title, body, data = {}) => {
    if (!initialized) {
      console.error("Firebase Admin not initialized");
      return { success: false, error: "Firebase not initialized" };
    }

    if (!fcmTokens || fcmTokens.length === 0) {
      return { success: false, error: "No FCM tokens provided" };
    }

    try {
      const message = {
        notification: {
          title: title,
          body: body,
        },
        data: {
          ...Object.keys(data).reduce((acc, key) => {
            acc[key] = String(data[key]);
            return acc;
          }, {}),
          click_action: "FLUTTER_NOTIFICATION_CLICK",
        },
        tokens: fcmTokens,
        android: {
          priority: "high",
          notification: {
            sound: "default",
            channelId: "event_channel",
          },
        },
        apns: {
          payload: {
            aps: {
              sound: "default",
              badge: 1,
            },
          },
        },
      };

      const response = await admin.messaging().sendEachForMulticast(message);

      if (response.failureCount > 0) {
        const invalidTokens = [];
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            if (
              resp.error?.code === "messaging/invalid-registration-token" ||
              resp.error?.code === "messaging/registration-token-not-registered"
            ) {
              invalidTokens.push(fcmTokens[idx]);
            }
          }
        });
        return {
          success: true,
          successCount: response.successCount,
          failureCount: response.failureCount,
          invalidTokens,
        };
      }

      return {
        success: true,
        successCount: response.successCount,
        failureCount: response.failureCount,
      };
    } catch (error) {
      console.error("Error sending messages:", error.message);
      return { success: false, error: error.message };
    }
  },
};
