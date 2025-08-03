// Working database connection helper
export async function getTranscriptionsForUser(userId: number) {
  console.log('Getting transcriptions for user:', userId);
  
  try {
    const { Pool, neonConfig } = require('@neondatabase/serverless');
    const ws = require('ws');
    
    neonConfig.webSocketConstructor = ws;
    
    const pool = new Pool({ 
      connectionString: process.env.DATABASE_URL 
    });
    
    console.log('Executing database query...');
    const result = await pool.query(
      'SELECT * FROM transcriptions WHERE user_id = $1 ORDER BY id DESC',
      [userId]
    );
    
    console.log(`Found ${result.rows.length} transcriptions in database`);
    
    const transcriptions = result.rows.map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      filename: row.filename,
      originalText: row.original_text,
      duration: row.duration,
      wordCount: row.word_count,
      processingTime: row.processing_time,
      createdAt: row.created_at,
      audioUrl: row.audio_url,
      shareToken: row.share_token,
      isPublic: row.is_public,
    }));
    
    console.log('Returning processed transcriptions');
    return transcriptions;
    
  } catch (error: any) {
    console.error('Database helper error:', error);
    throw new Error(`Database query failed: ${error.message}`);
  }
}