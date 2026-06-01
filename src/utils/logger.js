const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG',
};

function formatLog(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  const metaStr = Object.keys(meta).length > 0 ? ` | ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] [${level}] ${message}${metaStr}`;
}

export const logger = {
  error: (message, meta = {}) => console.error(formatLog(LOG_LEVELS.ERROR, message, meta)),
  warn: (message, meta = {}) => console.warn(formatLog(LOG_LEVELS.WARN, message, meta)),
  info: (message, meta = {}) => console.log(formatLog(LOG_LEVELS.INFO, message, meta)),
  debug: (message, meta = {}) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(formatLog(LOG_LEVELS.DEBUG, message, meta));
    }
  },
};
