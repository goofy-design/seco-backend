// src/services/folderService.ts
import { supabase } from "../config/supabase";

export async function createFolder(
  userId: string,
  name: string,
  parentId: string | null = null,
  metaData: Record<string, any> = {}
) {
  const { data, error } = await supabase
    .from("folders")
    .insert([
      { name, user_id: userId, parent_id: parentId, meta_data: metaData },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function editFolder(
  folderId: string,
  name: string,
  parentId: string | null = null,
  metaData: Record<string, any> = {}
) {
  const { data, error } = await supabase
    .from("folders")
    .update({ name, parent_id: parentId, meta_data: metaData })
    .eq("id", folderId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getFolderContents(userId: string, folderId: string) {
  const [folderRes, subfoldersRes, filesRes] = await Promise.all([
    supabase
      .from("folders")
      .select("*")
      .eq("id", folderId)
      .eq("user_id", userId)
      .single(),
    supabase
      .from("folders")
      .select("*")
      .eq("parent_id", folderId)
      .eq("user_id", userId),
    supabase
      .from("files")
      .select("*")
      .eq("folder_id", folderId)
      .eq("user_id", userId),
  ]);

  if (folderRes.error || subfoldersRes.error || filesRes.error)
    throw folderRes.error || subfoldersRes.error || filesRes.error;

  return {
    folder: folderRes.data,
    subfolders: subfoldersRes.data,
    files: filesRes.data,
  };
}

export async function renameFolder(
  userId: string,
  folderId: string,
  name: string
) {
  const { data, error } = await supabase
    .from("folders")
    .update({ name })
    .eq("id", folderId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function moveFolder(
  userId: string,
  folderId: string,
  targetParentId: string | null
) {
  const { data, error } = await supabase
    .from("folders")
    .update({ parent_id: targetParentId })
    .eq("id", folderId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteFolder(folderId: string) {
  // Delete folder and auto cascade will happen. delete only the folder by its id
  const { error } = await supabase.from("folders").delete().eq("id", folderId);
  if (error) throw error;
  return { success: true };
}

export async function getFolderTree(userId: string, folderId: string) {
  const { data, error } = await supabase.rpc("get_folder_tree", {
    folder_id_input: folderId,
    user_id_input: userId,
  });
  if (error) throw error;
  return data;
}

export async function getFullFolderTreeWithFiles(userId: string) {
  const { data, error } = await supabase.rpc("get_complete_folder_tree", {
    user_id_input: userId,
  });
  if (error) throw error;
  return data;
}

export async function getFullFolderTreeFromFolderId(folderId: string) {
  const { data, error } = await supabase.rpc("build_folder_tree", {
    input_folder_id: folderId,
  });
  if (error) throw error;
  return data;
}
