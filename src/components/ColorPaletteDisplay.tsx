import type { Palette, ColorInfo } from '../types/color';
import ColorDisplay from './ColorDisplay';

interface ColorPaletteDisplayProps {
  palette: Palette;
}

const ColorPaletteDisplay: React.FC<ColorPaletteDisplayProps> = ({ palette }) => {
  const renderColorList = (title: string, colors: ColorInfo[]) => (
    <section>
      <h3>{title} ({colors.length})</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        {colors.map((color, index) => (
          <ColorDisplay key={`${title}-${index}`} color={color} />
        ))}
      </div>
    </section>
  );

  return (
    <div>
      <h2>🎨 Основная палитра ({palette.allColors.length} цветов)</h2>
      {renderColorList('Все извлеченные цвета и их противоположности', palette.allColors)}

      <hr style={{ margin: '20px 0' }} />

      <h2>📊 Классифицированные группы</h2>
      {renderColorList('Акцентные (Насыщенные, Заметные)', palette.accentColors)}
      {renderColorList('Приглушённые (Менее насыщенные)', palette.mutedColors)}
      {renderColorList('Светлые (Высокая яркость)', palette.lightColors)}
      {renderColorList('Тёмные (Низкая яркость)', palette.darkColors)}
    </div>
  );
};

export default ColorPaletteDisplay;
