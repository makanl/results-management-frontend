# Result System Frontend

A comprehensive React-based frontend application for managing academic results with role-based access control and Two-Factor Authentication (2FA).

## 🌟 Features

### 🔐 Authentication & Security
- **Two-Factor Authentication (2FA)** - Mandatory for all users
- **QR Code Setup** - Easy 2FA configuration with authenticator apps
- **JWT Token Management** - Secure access and refresh token handling
- **Role-Based Access Control** - Different permissions for different user types

### 👥 User Roles & Permissions
- **Lecturer** - Create, edit, and submit course results
- **Department Review Officer (DRO)** - Review and approve/reject results
- **Faculty Review Officer (FRO)** - Final review and approval
- **Correction Officer (CO)** - Handle result corrections and updates

### 📊 Result Management
- **Course Results** - Create and manage individual course results
- **Student Scores** - Input and validate student scores
- **Status Tracking** - Draft, Submitted, Pending, Approved, Rejected
- **CA Configuration** - Customizable Continuous Assessment settings
- **Bulk Operations** - Import/export and batch processing

### 🎨 User Interface
- **Modern Design** - Built with Tailwind CSS and Heroicons
- **Responsive Layout** - Works on desktop, tablet, and mobile
- **Real-time Updates** - Dynamic status badges and notifications
- **Interactive Dashboards** - Role-specific views and statistics

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/makanl/result-system-frontend.git
   cd result-system-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── CoursePage.tsx  # Course card display
│   ├── Sidebar.tsx     # Navigation sidebar
│   └── TwoFactorVerification.tsx  # 2FA setup/verification
├── contexts/           # React context providers
│   ├── AuthContext.tsx # Authentication state management
│   └── AuthProvider.tsx # Auth provider implementation
├── pages/              # Main application pages
│   ├── DashboardPage.tsx      # Main dashboard
│   ├── LoginPage.tsx          # Authentication page
│   ├── CourseResultsPage.tsx  # Course result management
│   ├── SubmittedResultsPage.tsx # Submitted results review
│   └── SubmittedResultScorePage.tsx # Individual result editing
├── services/           # API and external services
│   └── api.ts         # Axios configuration and interceptors
└── types/              # TypeScript type definitions
```

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
VITE_API_BASE_URL=https://result-system.onrender.com
VITE_APP_NAME=Result System
```

### API Configuration
The application is configured to work with the Result System backend API:
- **Base URL**: `https://result-system.onrender.com`
- **Authentication**: JWT-based with 2FA
- **Endpoints**: RESTful API with proper error handling

## 📱 Two-Factor Authentication (2FA)

### Setup Flow
1. **Login** with username and password
2. **QR Code Generation** - Scan with authenticator app
3. **OTP Verification** - Enter 6-digit code
4. **Access Granted** - Redirect to dashboard

### Supported Authenticator Apps
- Google Authenticator
- Authy
- Microsoft Authenticator
- Any TOTP-compatible app

### Security Features
- **Temporary Credential Storage** - Credentials stored only during 2FA setup
- **Automatic Cleanup** - All temporary data removed after successful authentication
- **Session Management** - Secure token handling and refresh

## 🎯 User Workflows

### Lecturer Workflow
1. **Login** with 2FA
2. **View Courses** - See assigned courses with status badges
3. **Create Results** - Input student scores and CA configuration
4. **Save Draft** - Work in progress saved locally
5. **Submit Results** - Send to department for review

### DRO Workflow
1. **Review Submissions** - View all submitted results
2. **Approve/Reject** - Make decisions on result quality
3. **Request Corrections** - Send back for modifications
4. **Forward to Faculty** - Approve for final review

### FRO Workflow
1. **Final Review** - Last approval step
2. **Approve Results** - Make results official
3. **Monitor System** - Overview of all results

### Correction Officer Workflow
1. **Handle Corrections** - Process rejected results
2. **Update Scores** - Modify student grades
3. **Resubmit** - Send back through approval process

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy to GitHub Pages
```bash
npm run deploy
```

### Manual Deployment
1. Build the project: `npm run build`
2. Upload `dist/` folder contents to your hosting provider
3. Configure your web server for SPA routing

## 🛠️ Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run deploy` - Deploy to GitHub Pages

### Code Quality
- **TypeScript** - Full type safety
- **ESLint** - Code linting and formatting
- **Prettier** - Code formatting (via ESLint)
- **React Hooks** - Modern React patterns

### Testing
- **Component Testing** - Test individual components
- **Integration Testing** - Test user workflows
- **API Testing** - Test backend integration

## 📊 API Integration

### Authentication Endpoints
- `POST /result-system/auth/login/` - Initial login with 2FA setup
- `POST /result-system/auth/2fa-verify/` - 2FA code verification
- `GET /auth/users/me/` - Get current user information

### Result Management Endpoints
- `GET /result-system/courses/` - List all courses
- `POST /result-system/courses/` - Create new course result
- `PATCH /result-system/submitted-results/{id}/` - Update result status
- `GET /result-system/submitted-results/` - List submitted results

### Error Handling
- **HTTP Status Codes** - Proper error responses
- **User-Friendly Messages** - Clear error descriptions
- **Retry Mechanisms** - Automatic token refresh
- **Fallback Strategies** - Graceful degradation

## 🔒 Security Features

### Data Protection
- **No Sensitive Data Storage** - Credentials not stored in localStorage
- **Token Expiration** - Automatic refresh of expired tokens
- **Secure Headers** - Proper CORS and security headers
- **Input Validation** - Client-side and server-side validation

### Access Control
- **Role-Based Permissions** - Different features for different roles
- **Session Management** - Secure session handling
- **Route Protection** - Protected routes for authenticated users
- **Permission Validation** - Server-side permission checks

## 📱 Responsive Design

### Breakpoints
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

### Features
- **Touch-Friendly** - Optimized for mobile devices
- **Adaptive Layouts** - Responsive grid systems
- **Mobile Navigation** - Collapsible sidebar for mobile
- **Touch Gestures** - Swipe and tap interactions

## 🚀 Performance Optimization

### Code Splitting
- **Route-Based Splitting** - Lazy load page components
- **Component Splitting** - Dynamic imports for heavy components
- **Bundle Optimization** - Tree shaking and minification

### Caching
- **API Response Caching** - Cache frequently accessed data
- **Static Asset Caching** - Optimize image and CSS loading
- **Service Worker** - Offline functionality (future enhancement)

## 🔧 Troubleshooting

### Common Issues

#### 2FA Not Working
- **Check authenticator app** - Ensure app is generating correct codes
- **Verify time sync** - Authenticator app time must be accurate
- **Clear browser cache** - Remove old authentication data

#### Build Errors
- **Node version** - Ensure Node.js 18+ is installed
- **Dependencies** - Run `npm install` to update packages
- **TypeScript errors** - Check for type mismatches

#### API Connection Issues
- **Check backend status** - Verify backend is running
- **Network connectivity** - Ensure internet connection
- **CORS issues** - Check backend CORS configuration

### Debug Mode
Enable debug logging by setting environment variables:
```env
VITE_DEBUG=true
VITE_LOG_LEVEL=debug
```

## 📈 Future Enhancements

### Planned Features
- **Real-time Notifications** - WebSocket integration
- **Offline Support** - Service worker implementation
- **Advanced Analytics** - Detailed reporting and charts
- **Mobile App** - React Native version
- **Multi-language Support** - Internationalization

### Technical Improvements
- **Performance Monitoring** - Application performance metrics
- **Error Tracking** - Sentry integration for error reporting
- **Automated Testing** - CI/CD pipeline with automated tests
- **Code Coverage** - Comprehensive test coverage

## 🤝 Contributing

### Development Guidelines
1. **Fork the repository**
2. **Create a feature branch** - `git checkout -b feature/amazing-feature`
3. **Make your changes** - Follow the coding standards
4. **Test thoroughly** - Ensure all features work correctly
5. **Submit a pull request** - Detailed description of changes

### Code Standards
- **TypeScript** - Use strict typing
- **ESLint** - Follow linting rules
- **Component Structure** - Use functional components with hooks
- **State Management** - Use React Context for global state
- **Error Handling** - Proper error boundaries and fallbacks

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **React Team** - For the amazing framework
- **Tailwind CSS** - For the utility-first CSS framework
- **Heroicons** - For the beautiful icon set
- **Vite** - For the fast build tool
- **Backend Team** - For the robust API

## 📞 Support

### Getting Help
- **Documentation** - Check this README first
- **Issues** - Create GitHub issues for bugs
- **Discussions** - Use GitHub discussions for questions
- **Email** - Contact the development team

### Reporting Bugs
When reporting bugs, please include:
- **Browser version** and operating system
- **Steps to reproduce** the issue
- **Expected vs actual behavior**
- **Console errors** and network requests
- **Screenshots** if applicable

---

**Built with ❤️ by the Result System Team**
