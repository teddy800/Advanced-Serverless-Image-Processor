import React from 'react';
import { Box, Typography, Button, Card, CardContent } from '@mui/material';
import { motion } from 'framer-motion';
import { RefreshRounded, BugReportRounded } from '@mui/icons-material';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorId: Date.now().toString(36) + Math.random().toString(36).substr(2),
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('❌ Error Boundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo,
    });

    // Log error to monitoring service (if available)
    if (window.gtag) {
      window.gtag('event', 'exception', {
        description: error.toString(),
        fatal: true,
      });
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
            p: 3,
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Card
              sx={{
                maxWidth: 600,
                width: '100%',
                background: 'rgba(30, 41, 59, 0.8)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 3,
              }}
            >
              <CardContent sx={{ p: 4 }}>
                {/* Error Icon */}
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    mb: 3,
                  }}
                >
                  <motion.div
                    animate={{
                      rotate: [0, 10, -10, 0],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      repeatType: 'reverse',
                    }}
                  >
                    <Box
                      sx={{
                        width: 80,
                        height: 80,
                        borderRadius: '50%',
                        background: 'linear-gradient(45deg, #ef4444, #f97316)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '2.5rem',
                        boxShadow: '0 0 30px rgba(239, 68, 68, 0.5)',
                      }}
                    >
                      💥
                    </Box>
                  </motion.div>
                </Box>

                {/* Error Title */}
                <Typography
                  variant="h4"
                  sx={{
                    textAlign: 'center',
                    mb: 2,
                    fontWeight: 700,
                    background: 'linear-gradient(45deg, #ef4444, #f97316)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  Oops! Something went wrong
                </Typography>

                {/* Error Description */}
                <Typography
                  variant="body1"
                  sx={{
                    textAlign: 'center',
                    color: 'text.secondary',
                    mb: 4,
                    lineHeight: 1.6,
                  }}
                >
                  We encountered an unexpected error while processing your request. 
                  Don't worry, our team has been notified and we're working on a fix.
                </Typography>

                {/* Error Details (Development Mode) */}
                {process.env.NODE_ENV === 'development' && this.state.error && (
                  <Box
                    sx={{
                      mb: 4,
                      p: 2,
                      backgroundColor: 'rgba(0, 0, 0, 0.3)',
                      borderRadius: 2,
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{
                        color: 'error.main',
                        mb: 1,
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <BugReportRounded fontSize="small" />
                      Error Details (Development Mode)
                    </Typography>
                    <Typography
                      variant="body2"
                      component="pre"
                      sx={{
                        fontFamily: 'monospace',
                        fontSize: '0.75rem',
                        color: 'text.secondary',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        maxHeight: 200,
                        overflow: 'auto',
                      }}
                    >
                      {this.state.error.toString()}
                      {this.state.errorInfo?.componentStack}
                    </Typography>
                  </Box>
                )}

                {/* Error ID */}
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    textAlign: 'center',
                    color: 'text.disabled',
                    mb: 4,
                    fontFamily: 'monospace',
                  }}
                >
                  Error ID: {this.state.errorId}
                </Typography>

                {/* Action Buttons */}
                <Box
                  sx={{
                    display: 'flex',
                    gap: 2,
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Button
                    variant="contained"
                    startIcon={<RefreshRounded />}
                    onClick={this.handleReload}
                    sx={{
                      background: 'linear-gradient(45deg, #06b6d4, #a855f7)',
                      '&:hover': {
                        background: 'linear-gradient(45deg, #0891b2, #9333ea)',
                      },
                    }}
                  >
                    Reload Page
                  </Button>
                  
                  <Button
                    variant="outlined"
                    onClick={this.handleReset}
                    sx={{
                      borderColor: 'primary.main',
                      color: 'primary.main',
                      '&:hover': {
                        borderColor: 'primary.light',
                        backgroundColor: 'rgba(6, 182, 212, 0.1)',
                      },
                    }}
                  >
                    Try Again
                  </Button>
                </Box>

                {/* Help Text */}
                <Typography
                  variant="body2"
                  sx={{
                    textAlign: 'center',
                    color: 'text.disabled',
                    mt: 3,
                    fontSize: '0.875rem',
                  }}
                >
                  If the problem persists, please contact support with the error ID above.
                </Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;