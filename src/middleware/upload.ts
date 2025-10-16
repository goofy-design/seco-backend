import multer from "multer";

// Store files in memory for direct upload to Supabase
const storage = multer.memoryStorage();
const upload = multer({ storage });

export default upload;
