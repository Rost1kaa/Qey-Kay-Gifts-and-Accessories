export interface UploadResult {
  path: string;
  publicUrl: string;
}

export interface StorageAdapter {
  uploadProductImage(options: {
    filename: string;
    contentType: string;
    body: Buffer;
  }): Promise<UploadResult>;
}
