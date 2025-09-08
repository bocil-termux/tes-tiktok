class TikTokDownloader {
    constructor() {
        this.videos = [];
        this.selectedVideos = new Set();
        this.bindEvents();
    }

    bindEvents() {
        document.getElementById('checkButton').addEventListener('click', () => this.checkInput());
        document.getElementById('fetchButton').addEventListener('click', () => this.fetchVideos());
        document.getElementById('selectAll').addEventListener('click', () => this.toggleSelectAll());
        document.getElementById('downloadSelected').addEventListener('click', () => this.downloadSelected());
    }

    checkInput() {
        const input = document.getElementById('usernameInput').value.trim();
        if (!input) {
            this.showError('Input tidak boleh kosong');
            return;
        }

        this.clearError();

        // Jika ini adalah URL video langsung
        if (this.isVideoUrl(input)) {
            this.downloadSingleVideo(input);
            return;
        }

        // Jika ini adalah username
        const username = input.replace('@', '').trim();
        if (username.includes(' ')) {
            this.showError('Username tidak valid');
            return;
        }

        this.username = username;
        document.getElementById('countSection').classList.remove('hidden');
    }

    isVideoUrl(url) {
        const patterns = [
            /https?:\/\/(www\.)?tiktok\.com\/@[^/]+\/video\/\d+/,
            /https?:\/\/vm\.tiktok\.com\/[^/]+/,
            /https?:\/\/vt\.tiktok\.com\/[^/]+/
        ];
        return patterns.some(pattern => pattern.test(url));
    }

    async fetchVideos() {
        const count = document.getElementById('videoCount').value;
        if (!count || count < 1) {
            this.showError('Jumlah video harus lebih dari 0');
            return;
        }

        try {
            const response = await fetch('/api/fetch-videos', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username: this.username,
                    count: parseInt(count)
                })
            });

            const data = await response.json();
            
            if (data.error) {
                this.showError(data.error);
                return;
            }

            this.videos = data.videos;
            this.displayVideos();
            
        } catch (error) {
            this.showError('Gagal mengambil video: ' + error.message);
        }
    }

    displayVideos() {
        const container = document.getElementById('videosContainer');
        container.innerHTML = '';
        
        this.videos.forEach((video, index) => {
            const videoElement = document.createElement('div');
            videoElement.className = 'video-item';
            videoElement.innerHTML = `
                <input type="checkbox" id="video-${index}" data-index="${index}">
                <label for="video-${index}" class="video-title">${video.title}</label>
            `;
            container.appendChild(videoElement);
            
            // Add event listener to the checkbox
            videoElement.querySelector('input').addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.selectedVideos.add(index);
                } else {
                    this.selectedVideos.delete(index);
                }
            });
        });
        
        document.getElementById('videoList').classList.remove('hidden');
    }

    toggleSelectAll() {
        const checkboxes = document.querySelectorAll('#videosContainer input[type="checkbox"]');
        const allSelected = this.selectedVideos.size === this.videos.length;
        
        checkboxes.forEach((checkbox, index) => {
            checkbox.checked = !allSelected;
            if (!allSelected) {
                this.selectedVideos.add(index);
            } else {
                this.selectedVideos.delete(index);
            }
        });
    }

    async downloadSelected() {
        if (this.selectedVideos.size === 0) {
            this.showError('Pilih setidaknya satu video untuk didownload');
            return;
        }
        
        const videosToDownload = Array.from(this.selectedVideos).map(index => this.videos[index]);
        
        document.getElementById('progressSection').classList.remove('hidden');
        const progressBar = document.querySelector('.progress');
        const progressText = document.getElementById('progressText');
        const resultsContainer = document.getElementById('downloadResults');
        resultsContainer.innerHTML = '';
        
        let completed = 0;
        const total = videosToDownload.length;
        
        for (const video of videosToDownload) {
            try {
                progressText.textContent = `Mengunduh: ${video.title}`;
                
                const response = await fetch('/api/download', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        url: video.url
                    })
                });
                
                const data = await response.json();
                
                completed++;
                progressBar.style.width = `${(completed / total) * 100}%`;
                
                if (data.success) {
                    const resultElement = document.createElement('div');
                    resultElement.className = 'download-result download-success';
                    resultElement.innerHTML = `✅ ${data.title} berhasil diunduh`;
                    resultsContainer.appendChild(resultElement);
                    
                    // Create download link
                    const link = document.createElement('a');
                    link.href = data.downloadUrl;
                    link.download = `${data.title}.mp4`;
                    link.textContent = 'Klik untuk mengunduh';
                    link.className = 'download-link';
                    resultsContainer.appendChild(link);
                    
                } else {
                    const resultElement = document.createElement('div');
                    resultElement.className = 'download-result download-error';
                    resultElement.innerHTML = `❌ Gagal mengunduh: ${video.title}`;
                    resultsContainer.appendChild(resultElement);
                }
                
            } catch (error) {
                completed++;
                progressBar.style.width = `${(completed / total) * 100}%`;
                
                const resultElement = document.createElement('div');
                resultElement.className = 'download-result download-error';
                resultElement.innerHTML = `❌ Error: ${error.message}`;
                resultsContainer.appendChild(resultElement);
            }
        }
        
        progressText.textContent = `Unduhan selesai: ${completed}/${total} video berhasil diunduh`;
    }

    async downloadSingleVideo(url) {
        document.getElementById('progressSection').classList.remove('hidden');
        const progressBar = document.querySelector('.progress');
        const progressText = document.getElementById('progressText');
        const resultsContainer = document.getElementById('downloadResults');
        resultsContainer.innerHTML = '';
        
        progressText.textContent = 'Mengambil informasi video...';
        
        try {
            const response = await fetch('/api/download', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    url: url
                })
            });
            
            const data = await response.json();
            
            progressBar.style.width = '100%';
            
            if (data.success) {
                progressText.textContent = 'Unduhan berhasil!';
                
                const resultElement = document.createElement('div');
                resultElement.className = 'download-result download-success';
                resultElement.innerHTML = `✅ ${data.title} berhasil diunduh`;
                resultsContainer.appendChild(resultElement);
                
                // Create download link
                const link = document.createElement('a');
                link.href = data.downloadUrl;
                link.download = `${data.title}.mp4`;
                link.textContent = 'Klik untuk mengunduh';
                link.className = 'download-link';
                resultsContainer.appendChild(link);
                
            } else {
                progressText.textContent = 'Unduhan gagal';
                
                const resultElement = document.createElement('div');
                resultElement.className = 'download-result download-error';
                resultElement.innerHTML = `❌ Gagal mengunduh video`;
                resultsContainer.appendChild(resultElement);
            }
            
        } catch (error) {
            progressBar.style.width = '100%';
            progressText.textContent = 'Terjadi error';
            
            const resultElement = document.createElement('div');
            resultElement.className = 'download-result download-error';
            resultElement.innerHTML = `❌ Error: ${error.message}`;
            resultsContainer.appendChild(resultElement);
        }
    }

    showError(message) {
        const errorElement = document.getElementById('errorMessage');
        errorElement.textContent = message;
        errorElement.classList.remove('hidden');
    }

    clearError() {
        const errorElement = document.getElementById('errorMessage');
        errorElement.textContent = '';
        errorElement.classList.add('hidden');
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new TikTokDownloader();
});
