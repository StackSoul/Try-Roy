#!/bin/bash
# Export current Try Roy code for GitHub upload

echo "Creating clean export of Try Roy..."

# Create export directory
mkdir -p try-roy-export

# Copy source code files
cp -r client/ try-roy-export/
cp -r server/ try-roy-export/
cp -r shared/ try-roy-export/
cp -r migrations/ try-roy-export/

# Copy config files
cp package.json try-roy-export/
cp package-lock.json try-roy-export/
cp tsconfig.json try-roy-export/
cp vite.config.ts try-roy-export/
cp tailwind.config.ts try-roy-export/
cp postcss.config.js try-roy-export/
cp drizzle.config.ts try-roy-export/
cp components.json try-roy-export/
cp .replit try-roy-export/
cp .gitignore try-roy-export/

# Copy documentation
cp replit.md try-roy-export/
cp *.md try-roy-export/ 2>/dev/null || true

# Exclude large files and test data
echo "Excluding large files..."
find try-roy-export/ -name "*.mp3" -delete 2>/dev/null || true
find try-roy-export/ -name "*.mp4" -delete 2>/dev/null || true
find try-roy-export/ -name "*.wav" -delete 2>/dev/null || true
find try-roy-export/ -size +50M -delete 2>/dev/null || true

# Remove test directories
rm -rf try-roy-export/uploads/ 2>/dev/null || true
rm -rf try-roy-export/recordings/ 2>/dev/null || true
rm -rf try-roy-export/test_formats/ 2>/dev/null || true

echo "Export complete! Check try-roy-export/ folder"
echo "This contains your current Try Roy code without large files"