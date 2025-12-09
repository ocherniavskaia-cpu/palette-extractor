import { useState } from 'react';
import type { Palette } from './types/color';
import FileUploader from './components/FileUploader';
import ColorPaletteDisplay from './components/ColorPaletteDisplay';
import { extractPalette } from './lib/imageProcessor';

function App() {
  const [palette, setPalette] = useState<Palette | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageSelected = async (url: string) => {
    setError(null);
    setIsLoading(true);
    setImageUrl(url);
    setPalette(null);

    try {
      const result = await extractPalette(url);
      if (!result.allColors.length) {
        setError('Не удалось извлечь цвета. Попробуйте другую картинку.');
      } else {
        setPalette(result);
      }
      } catch (e) {
      console.error('ERROR FROM extractPalette:', e);
      setError('Ошибка анализа: ' + String(e));
  } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
      <h1>🎨 Создание палитры от Оли</h1>
      <p>Загрузи картинку — я вытащу из неё основную палитру.</p>

      <FileUploader onImageSelected={handleImageSelected} disabled={isLoading} />

      {imageUrl && (
        <div style={{ marginBottom: 20 }}>
          <h3>Предпросмотр изображения</h3>
          <img
            src={imageUrl}
            alt="Загруженное"
            style={{ maxWidth: 300, maxHeight: 300, objectFit: 'contain', borderRadius: 8 }}
          />
        </div>
      )}

      {isLoading && <p>Обрабатываю изображение…</p>}

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {palette && !isLoading && (
        <div style={{ marginTop: 20 }}>
          <ColorPaletteDisplay palette={palette} />
        </div>
      )}

      {!palette && !isLoading && !error && !imageUrl && (
        <p style={{ marginTop: 40, color: '#666' }}>
          Пока палитры нет — загрузите изображение выше.
        </p>
      )}
    </div>
  );
}

export default App;
