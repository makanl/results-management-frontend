# API Documentation - Result System Frontend

This document provides comprehensive information about the API integration, endpoints, and data structures used in the Result System Frontend.

## 🌐 Base Configuration

### API Base URL
```
Production: https://result-system.onrender.com
Development: http://localhost:8000 (if running locally)
```

### Authentication Headers
```typescript
// JWT Token Authentication
Authorization: JWT <access_token>

// Content Type
Content-Type: application/json
```

### Global Error Responses
```typescript
// Standard Error Format
{
  "detail": "Error message description",
  "status_code": 400,
  "timestamp": "2024-01-20T10:30:00Z"
}

// Common HTTP Status Codes
200: Success
201: Created
202: Accepted (2FA required)
400: Bad Request
401: Unauthorized
403: Forbidden
404: Not Found
500: Internal Server Error
```

## 🔐 Authentication Endpoints

### 1. Initial Login
**Endpoint:** `POST /result-system/auth/login/`

**Purpose:** Authenticate user credentials and initiate 2FA flow

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Responses:**

#### Success - 2FA Setup Required (202)
```json
{
  "detail": "2FA setup required. Scan QR code with your authenticator app.",
  "otp_secret": "NPX7H2WX3VIRKJPS",
  "qr_code": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAA...",
  "user_id": 123
}
```

#### Success - 2FA Verification Required (202)
```json
{
  "detail": "2FA code required.",
  "user_id": 123
}
```

#### Error - Invalid Credentials (401)
```json
{
  "detail": "Invalid credentials."
}
```

### 2. 2FA Verification
**Endpoint:** `POST /result-system/auth/2fa-verify/`

**Purpose:** Verify 2FA code and complete authentication

**Request Body:**
```json
{
  "user_id": 123,
  "otp_code": "123456",
  "otp_secret": "NPX7H2WX3VIRKJPS"  // Only for setup mode
}
```

**Responses:**

#### Success - Authentication Complete (200)
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

#### Error - Invalid 2FA Code (401)
```json
{
  "detail": "Invalid 2FA code."
}
```

#### Error - User Not Found (404)
```json
{
  "detail": "User not found."
}
```

### 3. Get Current User
**Endpoint:** `GET /auth/users/me/`

**Purpose:** Retrieve current authenticated user information

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Responses:**

#### Success (200)
```json
{
  "id": 123,
  "username": "john.doe",
  "email": "john.doe@university.edu",
  "first_name": "John",
  "last_name": "Doe",
  "is_lecturer": true,
  "is_dro": false,
  "is_fro": false,
  "is_co": false,
  "is_active": true,
  "date_joined": "2024-01-01T00:00:00Z",
  "last_login": "2024-01-20T10:30:00Z"
}
```

### 4. Token Refresh
**Endpoint:** `POST /auth/jwt/refresh/`

**Purpose:** Refresh expired access token

**Request Body:**
```json
{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

**Responses:**

#### Success (200)
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

## 📊 Course Management Endpoints

### 1. List All Courses
**Endpoint:** `GET /result-system/courses/`

**Purpose:** Retrieve list of all courses

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Query Parameters:**
```typescript
page?: number          // Page number for pagination
page_size?: number     // Number of items per page
search?: string        // Search by course code or title
status?: string        // Filter by status (D, P_D, P_F, A, C, R)
lecturer?: number      // Filter by lecturer ID
```

**Responses:**

#### Success (200)
```json
{
  "count": 150,
  "next": "https://api.example.com/courses/?page=2",
  "previous": null,
  "results": [
    {
      "id": 1,
      "course_code": "CS101",
      "course_title": "Introduction to Computer Science",
      "lecturer": {
        "id": 123,
        "username": "john.doe",
        "first_name": "John",
        "last_name": "Doe"
      },
      "status": "P_D",
      "student_count": 45,
      "created_at": "2024-01-15T09:00:00Z",
      "updated_at": "2024-01-20T10:30:00Z"
    }
  ]
}
```

### 2. Get Course Details
**Endpoint:** `GET /result-system/courses/{id}/`

**Purpose:** Retrieve detailed information about a specific course

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Responses:**

#### Success (200)
```json
{
  "id": 1,
  "course_code": "CS101",
  "course_title": "Introduction to Computer Science",
  "lecturer": {
    "id": 123,
    "username": "john.doe",
    "first_name": "John",
    "last_name": "Doe"
  },
  "status": "P_D",
  "students": [
    {
      "id": 1,
      "student_id": "2024001",
      "student_name": "Alice Johnson",
      "ca_scores": [85, 90, 88],
      "exam_score": 92,
      "total_score": 89.5,
      "grade": "A"
    }
  ],
  "ca_config": {
    "ca_count": 3,
    "ca_weights": [0.2, 0.2, 0.2],
    "exam_weight": 0.4,
    "total_weight": 1.0,
    "max_ca_score": 100,
    "max_exam_score": 100
  },
  "created_at": "2024-01-15T09:00:00Z",
  "updated_at": "2024-01-20T10:30:00Z"
}
```

### 3. Create Course Result
**Endpoint:** `POST /result-system/courses/`

**Purpose:** Create a new course result

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Request Body:**
```json
{
  "course_code": "CS101",
  "course_title": "Introduction to Computer Science",
  "ca_config": {
    "ca_count": 3,
    "ca_weights": [0.2, 0.2, 0.2],
    "exam_weight": 0.4,
    "max_ca_score": 100,
    "max_exam_score": 100
  },
  "students": [
    {
      "student_id": "2024001",
      "student_name": "Alice Johnson",
      "ca_scores": [85, 90, 88],
      "exam_score": 92
    }
  ]
}
```

**Responses:**

#### Success - Created (201)
```json
{
  "id": 1,
  "course_code": "CS101",
  "course_title": "Introduction to Computer Science",
  "status": "D",
  "message": "Course result created successfully"
}
```

### 4. Update Course Result
**Endpoint:** `PATCH /result-system/courses/{id}/`

**Purpose:** Update an existing course result

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Request Body:**
```json
{
  "students": [
    {
      "id": 1,
      "ca_scores": [88, 92, 90],
      "exam_score": 95
    }
  ],
  "ca_config": {
    "ca_weights": [0.25, 0.25, 0.2],
    "exam_weight": 0.3
  }
}
```

**Responses:**

#### Success (200)
```json
{
  "id": 1,
  "message": "Course result updated successfully",
  "updated_at": "2024-01-20T11:00:00Z"
}
```

## 📋 Submitted Results Endpoints

### 1. List Submitted Results
**Endpoint:** `GET /result-system/submitted-results/`

**Purpose:** Retrieve list of all submitted results for review

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Query Parameters:**
```typescript
page?: number          // Page number for pagination
page_size?: number     // Number of items per page
status?: string        // Filter by status
lecturer?: number      // Filter by lecturer ID
course_code?: string   // Filter by course code
```

**Responses:**

#### Success (200)
```json
{
  "count": 75,
  "next": "https://api.example.com/submitted-results/?page=2",
  "previous": null,
  "results": [
    {
      "id": 1,
      "course_code": "CS101",
      "course_title": "Introduction to Computer Science",
      "lecturer": {
        "id": 123,
        "username": "john.doe",
        "first_name": "John",
        "last_name": "Doe",
        "is_active": true
      },
      "status": "P_D",
      "student_count": 45,
      "submitted_at": "2024-01-20T10:30:00Z",
      "reviewed_at": null
    }
  ]
}
```

### 2. Get Submitted Result Details
**Endpoint:** `GET /result-system/submitted-results/{id}/`

**Purpose:** Retrieve detailed information about a submitted result

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Responses:**

#### Success (200)
```json
{
  "id": 1,
  "course_code": "CS101",
  "course_title": "Introduction to Computer Science",
  "lecturer": {
    "id": 123,
    "username": "john.doe",
    "first_name": "John",
    "last_name": "Doe",
    "is_active": true
  },
  "status": "P_D",
  "students": [
    {
      "id": 1,
      "student_id": "2024001",
      "student_name": "Alice Johnson",
      "ca_scores": [85, 90, 88],
      "exam_score": 92,
      "total_score": 89.5,
      "grade": "A"
    }
  ],
  "ca_config": {
    "ca_count": 3,
    "ca_weights": [0.2, 0.2, 0.2],
    "exam_weight": 0.4,
    "total_weight": 1.0,
    "max_ca_score": 100,
    "max_exam_score": 100
  },
  "submitted_at": "2024-01-20T10:30:00Z",
  "reviewed_at": null,
  "reviewer_notes": null
}
```

### 3. Update Result Status
**Endpoint:** `PATCH /result-system/submitted-results/{id}/`

**Purpose:** Update the status of a submitted result (approve, reject, request correction)

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Request Body:**
```json
{
  "status": "A",  // A=Approved, R=Rejected, C=Correction, P_F=Pending Faculty
  "reviewer_notes": "Results look good, approved for faculty review"
}
```

**Responses:**

#### Success (200)
```json
{
  "id": 1,
  "status": "A",
  "message": "Result status updated successfully",
  "reviewed_at": "2024-01-20T11:30:00Z"
}
```

## 🔧 CA Configuration Endpoints

### 1. Get CA Configuration
**Endpoint:** `GET /result-system/ca-config/`

**Purpose:** Retrieve available CA configuration templates

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Responses:**

#### Success (200)
```json
{
  "configs": [
    {
      "id": 1,
      "name": "Standard 3-CA",
      "ca_count": 3,
      "ca_weights": [0.2, 0.2, 0.2],
      "exam_weight": 0.4,
      "description": "Standard configuration with 3 CA tests"
    },
    {
      "id": 2,
      "name": "Heavy CA",
      "ca_count": 4,
      "ca_weights": [0.25, 0.25, 0.2, 0.2],
      "exam_weight": 0.1,
      "description": "Configuration with heavy CA weighting"
    }
  ]
}
```

## 📊 Dashboard Endpoints

### 1. Get Dashboard Statistics
**Endpoint:** `GET /result-system/dashboard/stats/`

**Purpose:** Retrieve dashboard statistics and overview data

**Headers:**
```typescript
Authorization: JWT <access_token>
```

**Responses:**

#### Success (200)
```json
{
  "total_courses": 150,
  "draft_courses": 25,
  "submitted_courses": 45,
  "pending_review": 30,
  "approved_courses": 40,
  "rejected_courses": 10,
  "total_students": 6750,
  "recent_activities": [
    {
      "id": 1,
      "action": "Result submitted",
      "course_code": "CS101",
      "lecturer": "John Doe",
      "timestamp": "2024-01-20T10:30:00Z"
    }
  ]
}
```

## 🚨 Error Handling

### Common Error Scenarios

#### Authentication Errors
```typescript
// 401 Unauthorized
{
  "detail": "Authentication credentials were not provided."
}

// 403 Forbidden
{
  "detail": "You do not have permission to perform this action."
}
```

#### Validation Errors
```typescript
// 400 Bad Request
{
  "detail": "Validation failed",
  "errors": {
    "course_code": ["This field is required."],
    "ca_scores": ["Ensure this value is between 0 and 100."]
  }
}
```

#### Resource Not Found
```typescript
// 404 Not Found
{
  "detail": "Course result not found."
}
```

### Error Response Structure
```typescript
interface ErrorResponse {
  detail: string;
  status_code?: number;
  timestamp?: string;
  errors?: Record<string, string[]>;
  field_errors?: Record<string, string[]>;
}
```

## 🔄 Request/Response Interceptors

### Axios Request Interceptor
```typescript
api.interceptors.request.use((config) => {
  // Add JWT token to non-auth endpoints
  const isAuthEndpoint = config.url?.includes('/result-system/auth/') || 
                        config.url?.includes('/auth/jwt/');
  
  if (!isAuthEndpoint) {
    const token = localStorage.getItem('access');
    if (token) {
      config.headers['Authorization'] = `JWT ${token}`;
    }
  }
  
  // Log request details
  console.log('API Request:', {
    method: config.method?.toUpperCase(),
    url: `${config.baseURL}${config.url}`,
    headers: config.headers,
    data: config.data
  });
  
  return config;
});
```

### Axios Response Interceptor
```typescript
api.interceptors.response.use(
  (response) => {
    // Log successful responses
    console.log('API Response Success:', {
      status: response.status,
      url: response.config.url,
      dataLength: response.data ? Object.keys(response.data).length : 0
    });
    return response;
  },
  async (error) => {
    // Handle token refresh on 401 errors
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      
      try {
        const refreshToken = localStorage.getItem('refresh');
        if (refreshToken) {
          const refreshResponse = await axios.post('/auth/jwt/refresh/', {
            refresh: refreshToken
          });
          
          const newAccessToken = refreshResponse.data.access;
          localStorage.setItem('access', newAccessToken);
          
          // Retry original request with new token
          error.config.headers['Authorization'] = `JWT ${newAccessToken}`;
          return api(error.config);
        }
      } catch (refreshError) {
        // Clear invalid tokens and redirect to login
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    
    // Log error details
    console.error('API Error Response:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      data: error.response?.data,
      message: error.message
    });
    
    return Promise.reject(error);
  }
);
```

## 📱 Frontend Integration Examples

### 2FA Authentication Flow
```typescript
// 1. Initial login
const loginResponse = await api.post('/result-system/auth/login/', {
  username: 'john.doe',
  password: 'password123'
});

if (loginResponse.status === 202) {
  if (loginResponse.data.otp_secret && loginResponse.data.qr_code) {
    // 2FA setup required
    setTwoFactorSetup({
      otp_secret: loginResponse.data.otp_secret,
      qr_code: loginResponse.data.qr_code,
      user_id: loginResponse.data.user_id
    });
  } else {
    // 2FA verification required
    setRequiresTwoFactor(true);
    localStorage.setItem('temp_user_id', loginResponse.data.user_id.toString());
  }
}

// 2. 2FA verification
const verifyResponse = await api.post('/result-system/auth/2fa-verify/', {
  user_id: 123,
  otp_code: '123456',
  otp_secret: 'NPX7H2WX3VIRKJPS' // Only for setup mode
});

// 3. Store tokens and complete login
localStorage.setItem('access', verifyResponse.data.access);
localStorage.setItem('refresh', verifyResponse.data.refresh);
```

### Course Result Management
```typescript
// Create new course result
const createResponse = await api.post('/result-system/courses/', {
  course_code: 'CS101',
  course_title: 'Introduction to Computer Science',
  ca_config: {
    ca_count: 3,
    ca_weights: [0.2, 0.2, 0.2],
    exam_weight: 0.4,
    max_ca_score: 100,
    max_exam_score: 100
  },
  students: [
    {
      student_id: '2024001',
      student_name: 'Alice Johnson',
      ca_scores: [85, 90, 88],
      exam_score: 92
    }
  ]
});

// Update result status
const updateResponse = await api.patch('/result-system/submitted-results/1/', {
  status: 'A',
  reviewer_notes: 'Results approved for faculty review'
});
```

## 🔒 Security Considerations

### Token Management
- **Access tokens** expire and require refresh
- **Refresh tokens** should be stored securely
- **Automatic cleanup** of expired tokens
- **Token rotation** for enhanced security

### Data Validation
- **Client-side validation** for immediate feedback
- **Server-side validation** for security
- **Input sanitization** to prevent injection attacks
- **Type checking** with TypeScript

### CORS Configuration
- **Proper CORS headers** for cross-origin requests
- **Credential handling** for authenticated requests
- **Origin validation** to prevent unauthorized access

## 📈 Performance Optimization

### Request Optimization
- **Request batching** for multiple operations
- **Response caching** for frequently accessed data
- **Pagination** for large datasets
- **Compression** for response data

### Error Handling
- **Graceful degradation** for network issues
- **Retry mechanisms** for failed requests
- **User-friendly error messages**
- **Fallback strategies** for critical operations

---

This API documentation should be updated as the backend evolves. For questions or clarifications, please contact the development team or create an issue in the repository.
