import { useState } from 'react';
import { X } from 'lucide-react';
import { PIN_META } from '../utils/geo';

export default function PinModal({ coords, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('cafe');

  if (!coords) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim(),
      category,
      lat: coords.lat,
      lng: coords.lng,
    });
  };

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-box" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Drop a Place Pin</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form className="modal-form" onSubmit={submit}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Location: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
          </div>

          <div className="field">
            <label>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {Object.entries(PIN_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.emoji} {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Place / Alert Title *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Best Chai Stall, Heavy Traffic…"
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label>Short Note</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share a quick helpful tip for people nearby…"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Drop Pin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
