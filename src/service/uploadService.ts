import { supabase } from "../config/supabase";

const BUCKET_NAME = process.env.SUPABASE_BUCKET_NAME || "";

const uploadToSupabase = async (
  file: Express.Multer.File,
  folderName: string
): Promise<string> => {
  const fileName = `${folderName}/${Date.now()}-${file.originalname}`;

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
    });

  if (error) {
    throw new Error("Error uploading file to Supabase: " + error.message);
  }
  const { data: publicUrlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(fileName);

  if (!publicUrlData) {
    throw new Error("Failed to retrieve public URL for file.");
  }

  return publicUrlData.publicUrl;

  // return `${process.env.SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${fileName}`;
};

export default uploadToSupabase;
