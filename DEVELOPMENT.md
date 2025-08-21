# Development Guide - Result System Frontend

This document provides detailed technical information for developers working on the Result System Frontend project.

## 🏗️ Architecture Overview

### Technology Stack
- **Frontend Framework**: React 19 with TypeScript
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS 4
- **Icons**: Heroicons v2
- **State Management**: React Context API
- **HTTP Client**: Axios
- **Form Handling**: Formik + Yup validation
- **Routing**: React Router DOM v7
- **Charts**: Recharts

### Project Structure
```
src/
├── components/          # Reusable UI components
│   ├── CoursePage.tsx  # Course card with status badges
│   ├── Sidebar.tsx     # Navigation sidebar
│   └── TwoFactorVerification.tsx  # 2FA component
├── contexts/           # React context providers
│   ├── AuthContext.tsx # Authentication types and context
│   └── AuthProvider.tsx # Auth state management
├── pages/              # Main application pages
│   ├── DashboardPage.tsx      # Main dashboard
│   ├── LoginPage.tsx          # Authentication page
│   ├── CourseResultsPage.tsx  # Course result management
│   ├── SubmittedResultsPage.tsx # Submitted results review
│   └── SubmittedResultScorePage.tsx # Individual result editing
├── services/           # API and external services
│   └── api.ts         # Axios configuration and interceptors
├── types/              # TypeScript type definitions
└── utils/              # Utility functions
```

## 🔐 Authentication System

### Two-Factor Authentication (2FA) Implementation

#### Flow Overview
1. **Initial Login**: User submits username/password
2. **2FA Setup**: If user doesn't have 2FA, show QR code
3. **2FA Verification**: User enters 6-digit OTP code
4. **Token Generation**: Backend returns JWT tokens
5. **User Login**: Frontend stores tokens and redirects

#### Key Components

##### LoginPage.tsx
```typescript
// Main login logic
const handleSubmit = async (e: React.FormEvent) => {
  const response = await api.post('/result-system/auth/login/', { username, password });
  
  if (response.status === 202) {
    // 2FA required
    if (response.data.otp_secret && response.data.qr_code) {
      // Setup mode - show QR code
      setTwoFactorSetup({...});
    } else {
      // Verification mode - prompt for OTP
      setRequiresTwoFactor(true);
    }
  }
};
```

##### TwoFactorVerification.tsx
```typescript
// 2FA verification logic
const handleVerifyCode = async () => {
  const requestData = {
    user_id: twoFactorSetup?.user_id || localStorage.getItem('temp_user_id'),
    otp_code: otpCode,
    otp_secret: twoFactorSetup?.otp_secret
  };
  
  const response = await api.post('/result-system/auth/2fa-verify/', requestData);
  // Handle success/failure
};
```

#### Security Features
- **Temporary Credential Storage**: Username/password stored only during 2FA setup
- **Automatic Cleanup**: All temporary data removed after successful authentication
- **Token Management**: Secure JWT token handling with automatic refresh
- **Session Validation**: Proper session state management

### API Configuration

#### Axios Setup (api.ts)
```typescript
const api = axios.create({
  baseURL: 'https://result-system.onrender.com',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add JWT tokens
api.interceptors.request.use((config) => {
  const isAuthEndpoint = config.url?.includes('/result-system/auth/') || 
                        config.url?.includes('/auth/jwt/');
  
  if (!isAuthEndpoint) {
    const token = localStorage.getItem('access');
    if (token) {
      config.headers['Authorization'] = `JWT ${token}`;
    }
  }
  return config;
});

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      // Attempt token refresh
      // Retry original request
    }
    return Promise.reject(error);
  }
);
```

## 👥 User Role System

### Role Definitions
```typescript
interface User {
  id: number;
  username: string;
  email: string;
  is_lecturer: boolean;
  is_dro: boolean;
  is_fro: boolean;
  is_co: boolean;
  is_active: boolean;
}
```

### Permission System
```typescript
// Example permission check
const getUserPermissions = (user: User, resultStatus: string) => {
  return {
    canEdit: (user.is_lecturer && user.is_active && 
              (resultStatus === 'D' || resultStatus === 'C')) ||
             (user.is_dro && !user.is_active && 
              (resultStatus === 'D' || resultStatus === 'C')),
    
    canSubmit: (user.is_lecturer && user.is_active && 
                resultStatus === 'C') ||
               (user.is_dro && !user.is_active && 
                resultStatus === 'C'),
    
    canApprove: user.is_dro || user.is_fro,
    canReject: user.is_dro || user.is_fro,
  };
};
```

### Role-Based Routing
```typescript
// Protected route wrapper
const ProtectedRoute = ({ children, requiredRoles }: ProtectedRouteProps) => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredRoles && !requiredRoles.some(role => user[role])) {
    return <Navigate to="/unauthorized" replace />;
  }
  
  return children;
};
```

## 📊 Result Management System

### Status Flow
```
Draft (D) → Submitted (P_D) → Pending Faculty (P_F) → Approved (A)
    ↓
Correction (C) → Resubmitted (P_D)
    ↓
Rejected (R)
```

### Course Result Structure
```typescript
interface CourseResult {
  id: number;
  course_code: string;
  course_title: string;
  lecturer: User;
  status: 'D' | 'P_D' | 'P_F' | 'A' | 'C' | 'R';
  students: StudentScore[];
  ca_config: CAConfiguration;
  created_at: string;
  updated_at: string;
}

interface StudentScore {
  id: number;
  student_id: string;
  student_name: string;
  ca_scores: number[];
  exam_score: number;
  total_score: number;
  grade: string;
}
```

### CA Configuration
```typescript
interface CAConfiguration {
  ca_count: number;
  ca_weights: number[];
  exam_weight: number;
  total_weight: number;
  max_ca_score: number;
  max_exam_score: number;
}
```

## 🎨 UI Component System

### Design System
- **Colors**: Tailwind CSS color palette
- **Typography**: Inter font family
- **Spacing**: Consistent 4px grid system
- **Components**: Reusable component library

### Component Patterns

#### Status Badges
```typescript
const StatusBadge = ({ status, className = '' }: StatusBadgeProps) => {
  const statusConfig = {
    'D': { label: 'Drafted', color: 'bg-yellow-500' },
    'P_D': { label: 'Pending Department', color: 'bg-blue-500' },
    'P_F': { label: 'Pending Faculty', color: 'bg-purple-500' },
    'A': { label: 'Approved', color: 'bg-green-500' },
    'C': { label: 'Correction', color: 'bg-orange-500' },
    'R': { label: 'Rejected', color: 'bg-red-500' },
  };
  
  const config = statusConfig[status] || statusConfig['D'];
  
  return (
    <span className={`px-2 py-1 text-xs font-medium text-white rounded-full ${config.color} ${className}`}>
      {config.label}
    </span>
  );
};
```

#### Form Components
```typescript
const FormInput = ({ label, error, ...props }: FormInputProps) => (
  <div className="space-y-2">
    <label className="block text-sm font-medium text-gray-700">
      {label}
    </label>
    <input
      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
        error ? 'border-red-500' : 'border-gray-300'
      }`}
      {...props}
    />
    {error && <p className="text-sm text-red-600">{error}</p>}
  </div>
);
```

## 🚀 Performance Optimization

### Code Splitting
```typescript
// Lazy load page components
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CourseResultsPage = lazy(() => import('./pages/CourseResultsPage'));

// Route-based splitting
<Suspense fallback={<LoadingSpinner />}>
  <Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/courses/:id" element={<CourseResultsPage />} />
  </Routes>
</Suspense>
```

### Memoization
```typescript
// Memoize expensive calculations
const memoizedPermissions = useMemo(() => 
  getUserPermissions(user, resultStatus), 
  [user, resultStatus]
);

// Memoize callback functions
const handleSubmit = useCallback(async (data: FormData) => {
  // Submit logic
}, [dependencies]);
```

### Bundle Optimization
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@heroicons/react', 'tailwindcss'],
          forms: ['formik', 'yup'],
        },
      },
    },
  },
});
```

## 🧪 Testing Strategy

### Component Testing
```typescript
// Example test for StatusBadge component
import { render, screen } from '@testing-library/react';
import StatusBadge from '../components/StatusBadge';

describe('StatusBadge', () => {
  it('renders correct label for draft status', () => {
    render(<StatusBadge status="D" />);
    expect(screen.getByText('Drafted')).toBeInTheDocument();
  });
  
  it('applies correct CSS classes', () => {
    render(<StatusBadge status="A" />);
    const badge = screen.getByText('Approved');
    expect(badge).toHaveClass('bg-green-500');
  });
});
```

### Integration Testing
```typescript
// Test complete 2FA flow
describe('2FA Authentication Flow', () => {
  it('completes 2FA setup and login', async () => {
    // Mock API responses
    // Simulate user interactions
    // Verify final state
  });
});
```

### API Testing
```typescript
// Test API error handling
describe('API Error Handling', () => {
  it('handles 401 authentication errors', async () => {
    // Mock 401 response
    // Verify error handling
    // Check user feedback
  });
});
```

## 🔧 Development Workflow

### Git Workflow
1. **Feature Branch**: `git checkout -b feature/2fa-implementation`
2. **Development**: Make changes with proper commits
3. **Testing**: Ensure all tests pass
4. **Pull Request**: Create PR with detailed description
5. **Code Review**: Address feedback and make changes
6. **Merge**: Merge to main branch

### Commit Convention
```
feat: add 2FA authentication system
fix: resolve 2FA verification 401 error
docs: update API documentation
style: improve button styling
refactor: simplify authentication logic
test: add 2FA component tests
```

### Code Quality
- **ESLint**: Enforce coding standards
- **Prettier**: Consistent code formatting
- **TypeScript**: Strict type checking
- **Pre-commit Hooks**: Run checks before commits

## 🚀 Deployment Process

### Build Process
```bash
# Install dependencies
npm install

# Run tests
npm run test

# Build for production
npm run build

# Preview build
npm run preview

# Deploy to GitHub Pages
npm run deploy
```

### Environment Configuration
```bash
# Development
VITE_API_BASE_URL=http://localhost:8000
VITE_DEBUG=true

# Production
VITE_API_BASE_URL=https://result-system.onrender.com
VITE_DEBUG=false
```

### Deployment Checklist
- [ ] All tests passing
- [ ] Build successful without warnings
- [ ] Environment variables configured
- [ ] API endpoints accessible
- [ ] 2FA flow working correctly
- [ ] Responsive design verified
- [ ] Performance metrics acceptable

## 📊 Monitoring & Debugging

### Console Logging
```typescript
// Development logging
if (import.meta.env.DEV) {
  console.log('2FA Request:', requestData);
  console.log('2FA Response:', response.data);
}

// Error logging
console.error('2FA Verification Error:', error);
console.error('Error Response:', error.response);
console.error('Error Data:', error.response?.data);
```

### Performance Monitoring
```typescript
// Measure component render time
const startTime = performance.now();
// Component logic
const endTime = performance.now();
console.log(`Component rendered in ${endTime - startTime}ms`);
```

### Error Boundaries
```typescript
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

## 🔮 Future Development

### Planned Features
- **Real-time Updates**: WebSocket integration for live notifications
- **Offline Support**: Service worker for offline functionality
- **Advanced Analytics**: Detailed reporting and data visualization
- **Mobile App**: React Native version
- **Multi-language**: Internationalization support

### Technical Debt
- **Test Coverage**: Increase test coverage to >90%
- **Performance**: Implement virtual scrolling for large datasets
- **Accessibility**: Improve ARIA labels and keyboard navigation
- **Bundle Size**: Optimize bundle size and implement code splitting

### Architecture Improvements
- **State Management**: Consider Redux Toolkit for complex state
- **API Layer**: Implement React Query for better data fetching
- **Error Handling**: Centralized error handling system
- **Logging**: Structured logging with log levels

---

This development guide should be updated as the project evolves. For questions or suggestions, please create an issue or discussion in the repository.
