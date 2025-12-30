const fs = require('fs');
const path = require('path');

// Create a simple PNG header for a colored square
function createPNG(width, height, color = [59, 130, 246]) { // Blue color
  const data = [];
  
  // PNG signature
  data.push(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A);
  
  // IHDR chunk
  const ihdr = [];
  ihdr.push(...intToBytes(width, 4)); // Width
  ihdr.push(...intToBytes(height, 4)); // Height
  ihdr.push(8); // Bit depth
  ihdr.push(2); // Color type (RGB)
  ihdr.push(0, 0, 0); // Compression, filter, interlace
  
  data.push(...createChunk('IHDR', ihdr));
  
  // IDAT chunk (image data)
  const imageData = [];
  for (let y = 0; y < height; y++) {
    imageData.push(0); // Filter type
    for (let x = 0; x < width; x++) {
      imageData.push(...color); // RGB values
    }
  }
  
  // Simple compression (no actual compression for simplicity)
  const compressed = [0x78, 0x9C, 0x01, ...intToBytes(imageData.length, 2, true), ...intToBytes(~imageData.length & 0xFFFF, 2, true), ...imageData];
  
  // Add Adler-32 checksum (simplified)
  const adler = 1;
  compressed.push(...intToBytes(adler, 4));
  
  data.push(...createChunk('IDAT', compressed));
  
  // IEND chunk
  data.push(...createChunk('IEND', []));
  
  return Buffer.from(data);
}

function intToBytes(value, bytes, littleEndian = false) {
  const result = [];
  for (let i = 0; i < bytes; i++) {
    if (littleEndian) {
      result.push((value >> (i * 8)) & 0xFF);
    } else {
      result.push((value >> ((bytes - 1 - i) * 8)) & 0xFF);
    }
  }
  return result;
}

function createChunk(type, data) {
  const length = intToBytes(data.length, 4);
  const typeBytes = Array.from(Buffer.from(type, 'ascii'));
  const crc = crc32([...typeBytes, ...data]);
  return [...length, ...typeBytes, ...data, ...intToBytes(crc, 4)];
}

function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0xEDB88320 : crc >>> 1;
    }
  }
  return (~crc) >>> 0;
}

// Create icons directory
const iconsDir = path.join(__dirname, 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate icons
const sizes = [192, 512];
sizes.forEach(size => {
  const png = createPNG(size, size);
  fs.writeFileSync(path.join(iconsDir, `icon-${size}x${size}.png`), png);
  console.log(`✅ Created icon-${size}x${size}.png`);
});

console.log('🎉 All icons created successfully!');
