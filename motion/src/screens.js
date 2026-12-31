// Drawings for the 3D devices: a made-up villa website ("Villa Azure") on a
// laptop and a phone, plus a "new booking" note. Plain 2D canvas, no images.
const FONT = '"Bricolage Grotesque", Figtree, system-ui, sans-serif';
const BODY = 'Figtree, system-ui, sans-serif';

const round = (c, x, y, w, h, r) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

// Sky, sea, sun, sand and a palm: the villa's photo.
const beach = (c, x, y, w, h, r) => {
  c.save();
  round(c, x, y, w, h, r);
  c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h * 0.62);
  sky.addColorStop(0, '#ffb36b');
  sky.addColorStop(0.55, '#ffd6a0');
  sky.addColorStop(1, '#9fd8ef');
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  c.fillStyle = '#fff4d6';
  c.beginPath();
  c.arc(x + w * 0.72, y + h * 0.46, h * 0.13, 0, Math.PI * 2);
  c.fill();
  const sea = c.createLinearGradient(0, y + h * 0.58, 0, y + h * 0.84);
  sea.addColorStop(0, '#2fa3d6');
  sea.addColorStop(1, '#0b5f99');
  c.fillStyle = sea;
  c.fillRect(x, y + h * 0.58, w, h * 0.27);
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 5; i += 1) c.fillRect(x + w * (0.1 + i * 0.17), y + h * (0.64 + (i % 2) * 0.07), w * 0.08, 2);
  c.fillStyle = '#f3d9a4';
  c.beginPath();
  c.moveTo(x, y + h * 0.82);
  c.quadraticCurveTo(x + w * 0.5, y + h * 0.76, x + w, y + h * 0.84);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.fill();
  // palm
  const px = x + w * 0.16;
  const py = y + h * 0.86;
  c.strokeStyle = '#4a2f1c';
  c.lineWidth = Math.max(3, w * 0.012);
  c.beginPath();
  c.moveTo(px, py);
  c.quadraticCurveTo(px + w * 0.05, y + h * 0.55, px + w * 0.02, y + h * 0.3);
  c.stroke();
  c.fillStyle = '#1f6b3a';
  const tx = px + w * 0.02;
  const ty = y + h * 0.3;
  [[-1, -0.2], [-0.8, 0.35], [0.9, -0.15], [1, 0.4], [0.1, -0.55]].forEach(([dx, dy]) => {
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + dx * w * 0.08, ty + dy * h * 0.2 - h * 0.08, tx + dx * w * 0.15, ty + dy * h * 0.2 + h * 0.05);
    c.quadraticCurveTo(tx + dx * w * 0.07, ty + dy * h * 0.1, tx, ty);
    c.fill();
  });
  c.restore();
};

const pill = (c, x, y, w, h, fill, text, color, size) => {
  c.fillStyle = fill;
  round(c, x, y, w, h, h / 2);
  c.fill();
  c.fillStyle = color;
  c.font = `700 ${size}px ${BODY}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x + w / 2, y + h / 2 + 1);
  c.textAlign = 'left';
};

export const drawLaptop = (c, W, H, glow) => {
  c.fillStyle = '#fbfaff';
  c.fillRect(0, 0, W, H);
  c.textBaseline = 'middle';
  c.fillStyle = '#1a0c3d';
  c.font = `800 30px ${FONT}`;
  c.fillText('Villa Azure', 40, 40);
  c.font = `500 20px ${BODY}`;
  c.fillStyle = '#54467f';
  ['Rooms', 'Gallery', 'Reviews'].forEach((t, i) => c.fillText(t, 520 + i * 110, 40));
  pill(c, W - 190, 20, 150, 42, '#f5a300', 'Book now', '#241400', 20);

  beach(c, 32, 78, W - 64, 330, 18);
  // Darken only the left side, behind the words, so the beach stays bright.
  const shade = c.createLinearGradient(32, 0, W * 0.62, 0);
  shade.addColorStop(0, 'rgba(16,6,40,.55)');
  shade.addColorStop(1, 'rgba(16,6,40,0)');
  c.fillStyle = shade;
  round(c, 32, 78, W - 64, 330, 18);
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = `800 46px ${FONT}`;
  c.fillText('Your private villa', 70, 170);
  c.fillText('in Montego Bay', 70, 222);
  c.font = `500 22px ${BODY}`;
  c.fillText('Ocean view · Pool · Sleeps 8', 72, 268);
  pill(c, 70, 300, 230, 54, glow ? '#ffbe2e' : '#f5a300', 'Check availability', '#241400', 21);

  // booking bar
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#e2d9fb';
  c.lineWidth = 2;
  round(c, 32, 428, W - 64, 92, 14);
  c.fill();
  c.stroke();
  [['Check in', 'Fri 9 Jan'], ['Check out', 'Mon 12 Jan'], ['Guests', '4 adults']].forEach(([a, b], i) => {
    const x = 60 + i * 240;
    c.fillStyle = '#7a6ba8';
    c.font = `600 16px ${BODY}`;
    c.fillText(a, x, 458);
    c.fillStyle = '#1a0c3d';
    c.font = `700 22px ${BODY}`;
    c.fillText(b, x, 488);
  });
  pill(c, W - 230, 446, 170, 56, glow ? '#6d3df0' : '#5a2bd6', 'Book', '#ffffff', 22);

  c.fillStyle = '#f5a300';
  c.font = `700 22px ${BODY}`;
  c.fillText('★★★★★', 40, 562);
  c.fillStyle = '#54467f';
  c.font = `500 19px ${BODY}`;
  c.fillText('4.9 from 120 guests  ·  Free cancellation  ·  Pay a deposit online', 160, 563);
};

export const drawPhone = (c, W, H, glow) => {
  c.fillStyle = '#fbfaff';
  c.fillRect(0, 0, W, H);
  c.textBaseline = 'middle';
  c.fillStyle = '#1a0c3d';
  c.font = `600 18px ${BODY}`;
  c.fillText('9:41', 26, 30);
  c.font = `800 30px ${FONT}`;
  c.fillText('Villa Azure', 26, 86);
  c.fillRect(W - 62, 76, 34, 4);
  c.fillRect(W - 62, 86, 34, 4);
  c.fillRect(W - 62, 96, 34, 4);
  beach(c, 18, 124, W - 36, 250, 22);
  c.fillStyle = '#1a0c3d';
  c.font = `800 36px ${FONT}`;
  c.fillText('Your private', 26, 420);
  c.fillText('villa in MoBay', 26, 462);
  c.fillStyle = '#54467f';
  c.font = `500 20px ${BODY}`;
  c.fillText('Ocean view · Pool · Sleeps 8', 26, 504);
  pill(c, 26, 534, W - 52, 62, glow ? '#ffbe2e' : '#f5a300', 'Book now', '#241400', 24);
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#e2d9fb';
  c.lineWidth = 2;
  round(c, 26, 616, W - 52, 110, 16);
  c.fill();
  c.stroke();
  c.fillStyle = '#7a6ba8';
  c.font = `600 17px ${BODY}`;
  c.fillText('Fri 9 Jan → Mon 12 Jan', 46, 650);
  c.fillStyle = '#1a0c3d';
  c.font = `700 22px ${BODY}`;
  c.fillText('3 nights · 4 guests', 46, 690);
  c.fillStyle = '#f5a300';
  c.font = `700 20px ${BODY}`;
  c.fillText('★★★★★', 26, 760);
  c.fillStyle = '#54467f';
  c.font = `500 18px ${BODY}`;
  c.fillText('4.9 · 120 reviews', 140, 761);
};

export const drawToast = (c, W, H) => {
  c.clearRect(0, 0, W, H);
  c.fillStyle = '#ffffff';
  round(c, 4, 4, W - 8, H - 8, 26);
  c.fill();
  c.fillStyle = '#f5a300';
  c.beginPath();
  c.arc(62, H / 2, 32, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#241400';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(48, H / 2);
  c.lineTo(58, H / 2 + 11);
  c.lineTo(78, H / 2 - 10);
  c.stroke();
  c.textBaseline = 'middle';
  c.fillStyle = '#1a0c3d';
  c.font = `800 30px ${FONT}`;
  c.fillText('New booking', 116, H / 2 - 18);
  c.fillStyle = '#54467f';
  c.font = `500 22px ${BODY}`;
  c.fillText('Villa Azure · 3 nights', 116, H / 2 + 20);
};
