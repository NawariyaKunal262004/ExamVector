# Start Redis if not running
$redisRunning = docker ps | Select-String -Pattern "redis"
if (-not $redisRunning) {
    Write-Host "Starting Redis container..."
    docker run --name redis -p 6379:6379 -d redis:alpine
} else {
    Write-Host "Redis is already running"
}

# Start the development server
Write-Host "Starting ExamVector API server..."
npm run dev