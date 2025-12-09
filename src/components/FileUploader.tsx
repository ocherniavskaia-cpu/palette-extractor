// src/components/FileUploader.tsx
import React, { useState } from 'react';

interface FileUploaderProps {
  onImageSelected: (url: string) => void;
  disabled?: boolean;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onImageSelected, disabled }) => {
  const [error, setError] = useState<string | null>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Нужен файл с изображением (jpg, png, webp и т.п.)');
      return;
    }

    setError(null);
    const url = URL.createObjectURL(file);
    onImageSelected(url);
  };

  return (
    <div style={{ marginBottom: 20 }}>
      <input
        id="image-input"
        type="file"
        accept="image/*"
        onChange={handleChange}
        style={{ display: 'none' }}
        disabled={disabled}
      />
      <label
        htmlFor="image-input"
        style={{
          display: 'inline-block',
          padding: '10px 20px',
          borderRadius: 8,
          backgroundColor: disabled ? '#ccc' : '#4f46e5',
          color: '#fff',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        {disabled ? 'Обработка…' : 'Загрузить изображение'}
      </label>
      {error && <div style={{ color: 'red', marginTop: 8 }}>{error}</div>}
    </div>
  );
};

export default FileUploader;
