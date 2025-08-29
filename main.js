// main.js
// Vanilla JS: Render image RGB pixels in 3D (canvas)

const imageInput = document.getElementById('imageInput');
const canvas = document.getElementById('canvas3d');
const ctx = canvas.getContext('2d');

// 3D rendering context (simple, not WebGL)
let points = [];
let angleY = 0;
let angleX = 0;
let dragging = false;
let lastX, lastY;
let scale3D = 4.0; // initial scale for zoom

imageInput.addEventListener('change', handleImage, false);
canvas.addEventListener('mousedown', e => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
});
canvas.addEventListener('mouseup', () => dragging = false);
canvas.addEventListener('mouseleave', () => dragging = false);

canvas.addEventListener('mousemove', e => {
    if (dragging) {
        angleY += (e.clientX - lastX) * 0.01;
        angleX += (e.clientY - lastY) * 0.01;
        lastX = e.clientX;
        lastY = e.clientY;
        draw3D();
    }
});

// Zoom with mouse wheel
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    // Zoom in/out
    if (e.deltaY < 0) {
        scale3D *= 1.1;
    } else {
        scale3D /= 1.1;
    }
    // Clamp scale
    scale3D = Math.max(1.0, Math.min(30.0, scale3D));
    draw3D();
});

function handleImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = function() {
        // Downscale for performance
        const tempCanvas = document.createElement('canvas');
        const maxDim = 50; // limit for speed
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
            if (w > h) {
                h = Math.round(h * maxDim / w);
                w = maxDim;
            } else {
                w = Math.round(w * maxDim / h);
                h = maxDim;
            }
        }
        tempCanvas.width = w;
        tempCanvas.height = h;
        const tctx = tempCanvas.getContext('2d');
        tctx.drawImage(img, 0, 0, w, h);
        const imgData = tctx.getImageData(0, 0, w, h).data;
        points = [];
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const idx = (y * w + x) * 4;
                const r = imgData[idx];
                const g = imgData[idx+1];
                const b = imgData[idx+2];
                points.push({ r, g, b });
            }
        }
        angleY = 0; angleX = 0;
        draw3D();
    };
    img.src = URL.createObjectURL(file);
}

function draw3D() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // 3D to 2D projection
    // Center RGB cube at (127,127,127), scale to fit
    const scale = scale3D;
    const cx = canvas.width/2, cy = canvas.height/2;

    // Draw axes
    drawAxis([0,0,0], [255,0,0], 'R', 'red');
    drawAxis([0,0,0], [0,255,0], 'G', 'lime');
    drawAxis([0,0,0], [0,0,255], 'B', 'blue');

    for (const p of points) {
        // Rotate
        let [x, y, z] = [p.r-127, p.g-127, p.b-127];
        // Y rotation
        let x1 = x * Math.cos(angleY) - z * Math.sin(angleY);
        let z1 = x * Math.sin(angleY) + z * Math.cos(angleY);
        // X rotation
        let y1 = y * Math.cos(angleX) - z1 * Math.sin(angleX);
        let z2 = y * Math.sin(angleX) + z1 * Math.cos(angleX);
        // Perspective
        let persp = 400/(400+z2);
        let px = cx + x1*scale*persp;
        let py = cy - y1*scale*persp;
        ctx.fillStyle = `rgb(${p.r},${p.g},${p.b})`;
        ctx.beginPath();
        ctx.arc(px, py, 2*persp, 0, 2*Math.PI);
        ctx.fill();
    }
}

// Draw a 3D axis from (x0,y0,z0) to (x1,y1,z1) with label
function drawAxis(start, end, label, color) {
    const scale = scale3D;
    const cx = canvas.width/2, cy = canvas.height/2;
    // Center at (127,127,127)
    function project([xr, yr, zr]) {
        let x = xr-127, y = yr-127, z = zr-127;
        // Y rotation
        let x1 = x * Math.cos(angleY) - z * Math.sin(angleY);
        let z1 = x * Math.sin(angleY) + z * Math.cos(angleY);
        // X rotation
        let y1 = y * Math.cos(angleX) - z1 * Math.sin(angleX);
        let z2 = y * Math.sin(angleX) + z1 * Math.cos(angleX);
        let persp = 400/(400+z2);
        let px = cx + x1*scale*persp;
        let py = cy - y1*scale*persp;
        return [px, py];
    }
    const [x0, y0] = project(start);
    const [x1, y1] = project(end);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.font = 'bold 20px Arial';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Place label a bit past the end
    ctx.fillText(label, x1 + (x1-x0)*0.07, y1 + (y1-y0)*0.07);
    ctx.restore();
}
