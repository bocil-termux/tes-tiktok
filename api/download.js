const express = require('express');
const cors = require('cors');
const axios = require('axios');
const app = express();

app.use(cors());
app.use(express.json());

// Serve static files from public directory
app.use(express.static('public'));

// API endpoint untuk mengambil video dari profil
app.post('/api/fetch-videos', async (req, res) => {
    const { username, count } = req.body;
    
    try {
        // Menggunakan API tikwm untuk mengambil data video dari profil
        const response = await axios.get(`https://tikwm.com/api/user/posts?unique_id=${username}&count=${count || 10}`);
        
        if (response.data && response.data.data && response.data.data.videos) {
            const videos = response.data.data.videos.map(video => ({
                id: video.video_id,
                title: video.title || 'TikTok Video',
                url: `https://www.tiktok.com/@${username}/video/${video.video_id}`,
                cover: video.cover
            }));
            
            res.json({ success: true, videos });
        } else {
            res.status(500).json({ error: 'Tidak dapat mengambil data video' });
        }
    } catch (error) {
        console.error('Error fetching videos:', error);
        res.status(500).json({ error: 'Gagal mengambil video: ' + error.message });
    }
});

// API endpoint untuk mendownload video
app.post('/api/download', async (req, res) => {
    const { url } = req.body;
    
    try {
        // Menggunakan API tikwm untuk mendapatkan link download
        const apiUrl = `https://tikwm.com/api/?url=${encodeURIComponent(url)}`;
        const response = await axios.get(apiUrl);
        
        if (response.data && response.data.data) {
            const videoData = response.data.data;
            
            res.json({
                success: true,
                title: videoData.title || 'tiktok_video',
                downloadUrl: videoData.play,
                duration: videoData.duration,
                author: videoData.author
            });
        } else {
            res.status(500).json({ error: 'Tidak dapat mengunduh video' });
        }
    } catch (error) {
        console.error('Error downloading video:', error);
        res.status(500).json({ error: 'Gagal mengunduh video: ' + error.message });
    }
});

// Handle root path
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// Export the Express API for Vercel
module.exports = app;
