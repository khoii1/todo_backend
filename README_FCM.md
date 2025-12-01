# Hướng dẫn cấu hình FCM (Firebase Cloud Messaging)

## Bước 1: Tạo Firebase Project

1. Truy cập [Firebase Console](https://console.firebase.google.com/)
2. Tạo một project mới hoặc chọn project hiện có
3. Thêm Android app và iOS app vào project

## Bước 2: Cấu hình Backend

### Option 1: Sử dụng Environment Variables (Khuyến nghị)

Thêm vào file `.env`:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour-Private-Key-Here\n-----END PRIVATE KEY-----\n"
```

**Cách lấy thông tin:**

1. Vào Firebase Console > Project Settings > Service Accounts
2. Click "Generate new private key"
3. File JSON sẽ được tải xuống
4. Copy các giá trị:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_PRIVATE_KEY` (giữ nguyên dấu ngoặc kép và `\n`)

### Option 2: Sử dụng Service Account File

1. Tải file JSON từ Firebase Console (Service Accounts > Generate new private key)
2. Đổi tên file thành `firebase-service-account.json`
3. Đặt file vào thư mục `todo_backend/src/config/`
4. **QUAN TRỌNG:** Thêm `firebase-service-account.json` vào `.gitignore` để không commit lên git

## Bước 3: Cấu hình Frontend - Android

1. Tải file `google-services.json` từ Firebase Console:

   - Vào Project Settings > Your apps > Android app
   - Tải file `google-services.json`

2. Đặt file vào: `todo_frontend/android/app/google-services.json`

3. Cập nhật `android/build.gradle`:

```gradle
buildscript {
    dependencies {
        // ... existing dependencies ...
        classpath 'com.google.gms:google-services:4.4.0'
    }
}
```

4. Cập nhật `android/app/build.gradle`:

```gradle
apply plugin: 'com.android.application'
apply plugin: 'com.google.gms.google-services'  // Thêm dòng này ở cuối file

dependencies {
    // ... existing dependencies ...
    implementation platform('com.google.firebase:firebase-bom:32.7.0')
    implementation 'com.google.firebase:firebase-messaging'
}
```

## Bước 4: Cấu hình Frontend - iOS

1. Tải file `GoogleService-Info.plist` từ Firebase Console:

   - Vào Project Settings > Your apps > iOS app
   - Tải file `GoogleService-Info.plist`

2. Đặt file vào: `todo_frontend/ios/Runner/GoogleService-Info.plist`

3. Cập nhật `ios/Runner/Info.plist`:

```xml
<key>FirebaseAppDelegateProxyEnabled</key>
<false/>
```

## Bước 5: Cài đặt Dependencies

### Backend:

```bash
cd todo_backend
npm install
```

### Frontend:

```bash
cd todo_frontend
flutter pub get
```

## Bước 6: Khởi động

### Backend:

```bash
npm run dev
```

### Frontend:

```bash
flutter run
```

## Kiểm tra

1. Đăng nhập vào app
2. FCM token sẽ tự động được lưu vào backend
3. Tạo một event với thời gian trong vòng 1-2 phút tới
4. Chờ đến thời gian event → Bạn sẽ nhận được notification

## Troubleshooting

### Backend không gửi được notification:

- Kiểm tra Firebase credentials trong `.env` hoặc `firebase-service-account.json`
- Kiểm tra logs trong console để xem lỗi cụ thể
- Đảm bảo FCM token đã được lưu trong database

### Frontend không nhận được notification:

- Kiểm tra permission đã được cấp chưa
- Kiểm tra `google-services.json` (Android) hoặc `GoogleService-Info.plist` (iOS) đã đặt đúng chưa
- Kiểm tra FCM token đã được gửi lên backend chưa
- Kiểm tra app có đang chạy không (foreground/background)

### Notification không hiển thị khi app đóng:

- Đảm bảo đã cấu hình background message handler
- Kiểm tra notification channel đã được tạo chưa (Android)
- Kiểm tra permissions (iOS)
