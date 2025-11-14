const { execSync } = require('child_process');

// Run the drizzle-kit push command
try {
  execSync('npx drizzle-kit push', { stdio: 'inherit', env: process.env });
} catch (error) {
  console.error('Database push failed:', error.message);
  process.exit(1);
}
