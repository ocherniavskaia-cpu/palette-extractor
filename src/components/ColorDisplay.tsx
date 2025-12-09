import React from 'react';
import type { ColorInfo } from '../types/color';

interface Props {
  color: ColorInfo;
}

const ColorDisplay: React.FC<Props> = ({ color }) => {
  return (
    <div
      style={{
        width: '120px',
        border: '1px solid #ccc',
        borderRadius: '8px',
        overflow: 'hidden',
        fontSize: '12px',
      }}
    >
      <div style={{ height: '60px', background: color.hex }} />
      <div style={{ padding: '6px', textAlign: 'center' }}>
        <strong>{color.hex}</strong>
        {color.invertedHex && <div>→ {color.invertedHex}</div>}
      </div>
    </div>
  );
};

export default ColorDisplay;
