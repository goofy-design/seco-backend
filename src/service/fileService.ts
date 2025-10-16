// src/services/fileService.ts
import { supabase } from "../config/supabase";
type FileMeta = {
  name: string;
  storage_path: string;
  file_type: string;
  size: number;
};

export const uploadFile = async (
  userId: string,
  folderId: string,
  fileMeta: FileMeta
) => {
  const { name, storage_path, file_type, size } = fileMeta;

  const { data, error } = await supabase
    .from("files")
    .insert([
      {
        name,
        folder_id: folderId,
        user_id: userId,
        storage_path,
        file_type,
        size,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const getFileDetails = async (userId: string, fileId: string) => {
  const { data, error } = await supabase
    .from("files")
    .select("*")
    .eq("id", fileId)
    .eq("user_id", userId)
    .single();

  if (error) throw error;
  return data;
};

export const moveFile = async (
  userId: string,
  fileId: string,
  targetFolderId: string
) => {
  const { data, error } = await supabase
    .from("files")
    .update({ folder_id: targetFolderId })
    .eq("id", fileId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const deleteFile = async (fileId: string) => {
  const { error } = await supabase
    .from("files")
    .delete()
    .eq("id", fileId);

  if (error) throw error;
  return { success: true };
};
