#!/usr/bin/env node

import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readdir, stat, mkdir, copyFile, rename } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const FRONTEND_PUBLIC_DIR = join(__dirname, '../../frontend/public');
const FRONTEND_IMAGES_DIR = join(FRONTEND_PUBLIC_DIR, 'sample-cards');
const BACKUP_DIR = join(FRONTEND_IMAGES_DIR, 'originals');

// Image optimization settings
const SETTINGS = {
  generated: {
    width: 600,
    height: 840, // Maintains 5:7 aspect ratio
    quality: 80,
    format: 'webp',
  },
  original: {
    width: 300,
    height: 400,
    quality: 85,
    format: 'jpeg',
  },
};

async function ensureBackupDir() {
  try {
    await mkdir(BACKUP_DIR, { recursive: true });
    console.log('✓ Backup directory created/verified');
  } catch (error) {
    console.error('Error creating backup directory:', error);
    throw error;
  }
}

async function backupOriginals() {
  try {
    const files = await readdir(FRONTEND_IMAGES_DIR);
    const imageFiles = files.filter(
      (file) => /\.(jpg|jpeg|png)$/i.test(file) && !file.startsWith('.')
    );

    console.log(`📦 Backing up ${imageFiles.length} original images...`);

    for (const file of imageFiles) {
      const srcPath = join(FRONTEND_IMAGES_DIR, file);
      const backupPath = join(BACKUP_DIR, file);

      try {
        await stat(backupPath);
        console.log(`  ⏭️  Skipping ${file} (backup already exists)`);
      } catch {
        await copyFile(srcPath, backupPath);
        console.log(`  ✓ Backed up ${file}`);
      }
    }
  } catch (error) {
    console.error('Error backing up files:', error);
    throw error;
  }
}

async function optimizeImage(inputPath, outputPath, isGenerated = true) {
  const settings = isGenerated ? SETTINGS.generated : SETTINGS.original;

  try {
    let pipeline = sharp(inputPath).resize(settings.width, settings.height, {
      fit: 'inside',
      withoutEnlargement: true,
    });

    if (settings.format === 'webp') {
      pipeline = pipeline.webp({ quality: settings.quality });
    } else {
      pipeline = pipeline.jpeg({ quality: settings.quality });
    }

    await pipeline.toFile(outputPath);

    const inputStats = await stat(inputPath);
    const outputStats = await stat(outputPath);
    const savings = (
      ((inputStats.size - outputStats.size) / inputStats.size) *
      100
    ).toFixed(1);

    return {
      originalSize: inputStats.size,
      optimizedSize: outputStats.size,
      savings: parseFloat(savings),
    };
  } catch (error) {
    console.error(`Error optimizing ${inputPath}:`, error);
    throw error;
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function processImages(targetFile = null) {
  try {
    // Process both sample-cards directory and root public directory
    const directories = [
      { path: FRONTEND_IMAGES_DIR, name: 'sample-cards' },
      { path: FRONTEND_PUBLIC_DIR, name: 'public root' },
    ];

    let totalOriginalSize = 0;
    let totalOptimizedSize = 0;
    let processedCount = 0;

    for (const dir of directories) {
      const files = await readdir(dir.path);
      let imageFiles = files.filter(
        (file) =>
          /\.(jpg|jpeg|png)$/i.test(file) &&
          !file.startsWith('.') &&
          file !== 'originals'
      );

      // If a specific file is requested, filter to only that file
      if (targetFile) {
        imageFiles = imageFiles.filter((file) => file === targetFile);
      }

      if (imageFiles.length === 0) continue;

      console.log(
        `🎨 Processing ${imageFiles.length} images in ${dir.name}...`
      );

      for (const file of imageFiles) {
        const inputPath = join(dir.path, file);
        const isGenerated = file.includes('-generated');
        const isOriginal = file.includes('-original');
        const isCardaroo = file === 'cardaroo.png';

        // Only process sample card images or cardaroo.png
        if (!isGenerated && !isOriginal && !isCardaroo) {
          console.log(
            `  ⏭️  Skipping ${file} (not a sample card image or cardaroo)`
          );
          continue;
        }

        // Determine output filename and path
        let outputFile;
        if (isGenerated || isCardaroo) {
          outputFile = file.replace(/\.(png|jpg|jpeg)$/i, '.webp');
        } else {
          // For originals, create a temp file first, then replace
          outputFile = file.replace(/\.(jpg|jpeg)$/i, '.optimized.$1');
        }

        const outputPath = join(dir.path, outputFile);

        try {
          const result = await optimizeImage(
            inputPath,
            outputPath,
            isGenerated || isCardaroo
          );
          totalOriginalSize += result.originalSize;
          totalOptimizedSize += result.optimizedSize;
          processedCount++;

          console.log(`  ✓ ${file} → ${outputFile}`);
          console.log(
            `    ${formatBytes(result.originalSize)} → ${formatBytes(result.optimizedSize)} (${result.savings}% smaller)`
          );

          // If we processed an original photo, rename the optimized file back to original name
          if (isOriginal && outputFile.includes('.optimized.')) {
            const finalPath = join(dir.path, file);
            await rename(outputPath, finalPath);
            console.log(`    📝 Renamed ${outputFile} → ${file}`);
          }
        } catch (error) {
          console.error(`  ❌ Failed to process ${file}:`, error.message);
        }
      }
    }

    const totalSavings = (
      ((totalOriginalSize - totalOptimizedSize) / totalOriginalSize) *
      100
    ).toFixed(1);

    console.log('\n📊 Optimization Summary:');
    console.log(`   Processed: ${processedCount} images`);
    console.log(`   Original total: ${formatBytes(totalOriginalSize)}`);
    console.log(`   Optimized total: ${formatBytes(totalOptimizedSize)}`);
    console.log(
      `   Total savings: ${totalSavings}% (${formatBytes(totalOriginalSize - totalOptimizedSize)})`
    );
  } catch (error) {
    console.error('Error processing images:', error);
    throw error;
  }
}

async function main() {
  console.log('🚀 Starting image optimization...\n');

  // Get target file from command line arguments
  const targetFile = process.argv[2];

  if (targetFile) {
    console.log(`🎯 Targeting specific file: ${targetFile}\n`);
  }

  try {
    await ensureBackupDir();
    await backupOriginals();
    await processImages(targetFile);

    console.log('\n✅ Image optimization completed successfully!');
    console.log('💡 Original images backed up to sample-cards/originals/');
    console.log(
      "💡 Don't forget to update your carousel to use .webp extensions for generated cards"
    );
  } catch (error) {
    console.error('\n❌ Image optimization failed:', error);
    process.exit(1);
  }
}

main();
