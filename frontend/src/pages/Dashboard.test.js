import { render, screen } from '@testing-library/react';
import Dashboard from './Dashboard';

// Mock the dependencies
jest.mock('../store/appStore', () => ({
  useAppStore: () => ({
    systemStatus: {
      online: true,
      localstack: 'healthy',
      s3: 'healthy',
      dynamodb: 'healthy',
      lambda: 'healthy',
      lastCheck: new Date().toISOString()
    },
    processingStats: {
      completed: 42,
      inProgress: 2,
      total: 44,
      failed: 0
    },
    analytics: {
      summary: {
        totalStorage: 1024000000
      }
    },
    images: [],
    updateSystemStatus: jest.fn(),
    addToProcessingQueue: jest.fn(),
    setImages: jest.fn()
  })
}));

jest.mock('../services/api', () => ({
  getImages: jest.fn().mockResolvedValue({ success: true, images: [] }),
  getAnalytics: jest.fn().mockResolvedValue({ success: true }),
  getHealth: jest.fn().mockResolvedValue({ status: 'healthy' }),
  isValidImageFormat: jest.fn().mockReturnValue(true),
  isValidImageSize: jest.fn().mockReturnValue(true),
  uploadImageDirect: jest.fn().mockResolvedValue({ success: true }),
  formatFileSize: jest.fn().mockReturnValue('1.0 MB')
}));

jest.mock('react-hot-toast', () => ({
  success: jest.fn(),
  error: jest.fn()
}));

describe('Dashboard Component', () => {
  test('renders dashboard title', () => {
    render(<Dashboard />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Advanced Serverless Image Processing Platform')).toBeInTheDocument();
  });

  test('renders quick stats', () => {
    render(<Dashboard />);
    expect(screen.getByText('Images Processed')).toBeInTheDocument();
    expect(screen.getByText('Currently Processing')).toBeInTheDocument();
    expect(screen.getByText('Storage Used')).toBeInTheDocument();
    expect(screen.getByText('Success Rate')).toBeInTheDocument();
  });

  test('renders upload section', () => {
    render(<Dashboard />);
    expect(screen.getByText('Upload Images')).toBeInTheDocument();
    expect(screen.getByText(/Drag & drop images or click to select/)).toBeInTheDocument();
  });

  test('renders system status', () => {
    render(<Dashboard />);
    expect(screen.getByText('System Status')).toBeInTheDocument();
    expect(screen.getByText('LocalStack')).toBeInTheDocument();
    expect(screen.getByText('S3 Storage')).toBeInTheDocument();
    expect(screen.getByText('DynamoDB')).toBeInTheDocument();
    expect(screen.getByText('Lambda Functions')).toBeInTheDocument();
  });

  test('renders recent images section', () => {
    render(<Dashboard />);
    expect(screen.getByText('Recent Images')).toBeInTheDocument();
  });
});