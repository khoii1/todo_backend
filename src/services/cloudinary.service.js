import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";

// Cấu hình Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Tạo storage cho multer
export const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "todo-app/events", // Thư mục lưu trên Cloudinary
    allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
    transformation: [
      {
        width: 1200,
        height: 1200,
        crop: "limit", // Giới hạn kích thước, không crop
        quality: "auto", // Tự động optimize chất lượng
      },
    ],
  },
});

// Helper function để xóa ảnh từ Cloudinary
export const deleteImage = async (imageUrl) => {
  try {
    // Extract public_id từ URL
    // URL format: https://res.cloudinary.com/cloud_name/image/upload/v1234567890/folder/filename.jpg
    const urlParts = imageUrl.split("/");
    const uploadIndex = urlParts.findIndex((part) => part === "upload");
    if (uploadIndex === -1) return;

    // Lấy phần sau "upload" (bao gồm version và folder/filename)
    const pathAfterUpload = urlParts.slice(uploadIndex + 1).join("/");
    // Loại bỏ extension để lấy public_id
    const publicId = pathAfterUpload.replace(/\.[^/.]+$/, "");

    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error("Error deleting image from Cloudinary:", error);
    throw error;
  }
};

export default cloudinary;

