# 🛡️ DataShadow Web

### Zero-Trust Personal Data Architecture

**Process locally. Share minimally. Preserve privacy.**

DataShadow Web is a privacy-first web application designed to reduce unnecessary exposure of sensitive personal information through browser-side computation, data minimization, and selective server communication.

## Problem Statement

Traditional web applications frequently transmit complete user profiles to centralized servers, even when only a small portion of the information is required.

DataShadow Web challenges this approach by performing sensitive computations locally and transmitting only the derived representation required for remote processing.

**Problem Statement ID:** 03SNH-WD-03

## Key Features

- Sensitive data identification and classification
- Field-level sensitivity assessment
- Local versus remote execution decisions
- Browser-side computation
- Privacy-preserving data minimization
- Strict server-side payload validation
- Online and offline processing
- Automatic fallback during server failure
- Browser-side result reconstruction
- Processing audit trail
- Installable Progressive Web Application (PWA)
- Payload size comparison

## System Architecture

```mermaid
flowchart TD
    A[Personal Profile] --> B[Browser-side Classification]
    B --> C[Local Computation]
    C --> D[Minimal Derived Payload]
    D --> E{Connectivity Available?}
    E -->|Yes| F[Express API]
    E -->|No| G[Local Processing]
    F --> H[Payload Validation]
    H --> I[Illustrative Benchmark]
    I --> J[Browser-side Reconstruction]
    F -->|Request Failure| G
    G --> J
    C --> J
    J --> K[Final Dashboard and Audit Trail]
```

## Privacy Processing Pipeline

### Stage 1: Identify and Classify

Personal information is classified into categories:

- Direct identifiers
- Quasi-identifiers
- Financial information
- Health information
- Behavioral information

Each field receives a sensitivity classification to support processing decisions.

### Stage 2: Compute Locally

The browser calculates derived features such as:

- Age bracket
- BMI category
- Debt-to-income band
- Coarse geographical region
- Illustrative cardiometabolic risk score

Raw personal information remains within the browser during the intended application workflow.

### Stage 3: Send the Minimum

Instead of transmitting the complete personal profile, the application sends only the derived score required by the benchmark API.

Example request:

```json
{
  "cardioMetabolicRisk": 50
}
```

Direct identifiers and raw financial and health measurements are excluded from the normal API request.

### Stage 4: Reconstruct Results

The browser combines locally computed information with the server response to display the final result without requiring the server to receive the complete personal profile.

When the server is unavailable, locally computed results remain accessible.

## Data Minimization Results

| Metric | Demonstration Result |
|---|---:|
| Original profile size | 309 bytes |
| Minimal API request body | 26 bytes |
| Bytes avoided | 283 bytes |
| Payload size reduction | 91.59% |
| Original profile fields | 13 |
| Transmitted fields | 1 |

The reduction is calculated as:

```
Reduction = ((309 - 26) / 309) × 100
          = 91.59%
```

These measurements represent the demonstration JSON payloads, not total network traffic or a formal measure of privacy.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Programming Language | TypeScript |
| Build Tool | Vite |
| Styling | CSS |
| Backend | Node.js |
| API Framework | Express.js |
| API Communication | REST API |
| Offline Support | Service Worker |
| PWA Integration | vite-plugin-pwa |
| Caching | Workbox |
| Version Control | Git |

## Project Structure

```
DataShadow Web/
├── client/
│   ├── public/
│   │   ├── datashadow.svg
│   │   ├── pwa-192x192.png
│   │   └── pwa-512x512.png
│   ├── src/
│   │   ├── assets/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
├── server/
│   ├── routes/
│   │   └── benchmark.js
│   ├── services/
│   │   └── benchmarkService.js
│   ├── index.js
│   ├── package.json
│   └── package-lock.json
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js compatible with the installed Vite version
- npm
- Git
- Modern web browser

### 1. Start the Backend

Open a terminal from the project root:

```bash
cd server
npm ci
node index.js
```

Backend URL:

```
http://localhost:5000
```

### 2. Start the Frontend

Open a separate terminal from the project root:

```bash
cd client
npm ci
npm run dev -- --port 5173 --strictPort
```

Frontend URL:

```
http://localhost:5173
```

### 3. Build and Test the PWA

From the client directory:

```bash
npm run build
npm run preview -- --port 5173 --strictPort
```

Stop the frontend development server before starting the preview server on the same port.

Open the preview URL in a supported browser to install the application and test service worker functionality.

## API Documentation

### Health Check

```
GET /
```

Returns the API availability status.

### Benchmark Endpoint

```
POST /api/benchmark
```

Request body:

```json
{
  "cardioMetabolicRisk": 50
}
```

Validation rules:

- The derived score is required.
- The score must be numeric.
- The score must be between 0 and 100.
- Unexpected fields are rejected.

The server returns an illustrative benchmark result for browser-side reconstruction.

## Offline Functionality

DataShadow Web uses a service worker to cache application resources.

After successful initial loading and caching, the application supports:

- Offline access to cached application resources
- Browser-side computation
- Simulated offline execution
- Automatic fallback when the backend is unavailable
- Local result presentation
- Installable desktop application experience

Remote benchmarking requires an available backend connection.

## Testing and Validation

| Test Case | Result |
|---|---|
| Sensitive data classification | Passed |
| Local computation | Passed |
| Minimal API request inspection | Passed |
| Valid API request | Passed |
| Unexpected field rejection | Passed |
| Invalid score rejection | Passed |
| Missing score rejection | Passed |
| Browser-side reconstruction | Passed |
| Simulated offline processing | Passed |
| Browser offline processing | Passed |
| Backend failure fallback | Passed |
| Service worker activation | Passed |
| PWA desktop installation | Passed |

## Security and Privacy

The application demonstrates the following principles:

- Data minimization
- Local-first computation
- Selective data disclosure
- Strict API input validation
- Separation of raw and derived information
- Transparent processing audit trail

### Dependency Security Review

The dependency audit reported:

| Component | Reported Vulnerabilities |
|---|---|
| Frontend production dependencies | 0 |
| Backend dependencies | 0 |
| Frontend development dependencies | 4 moderate |

The remaining development dependency findings involve the PWA build dependency chain, including glob and minimatch.

A forced dependency downgrade was avoided to preserve the tested PWA configuration. These findings require future remediation when compatible fixes are available.

## Limitations

- The application is an academic proof of concept.
- Derived health-related scores may still constitute sensitive information.
- Data minimization does not guarantee anonymity.
- The risk score and benchmark are illustrative and are not clinically validated.
- Server-side validation rejects unexpected fields but cannot prevent their initial receipt if an external client sends them.
- Offline functionality depends on successful initial application caching.
- Localhost deployment is intended for development and demonstration.
- Dependency audits do not constitute a complete security assessment.

## Future Enhancements

- Configurable sensitivity policies
- User-controlled disclosure permissions
- Differential privacy techniques
- Web Worker-based computation
- Production HTTPS deployment
- Automated privacy and security testing
- Advanced threat modeling
- Compatible dependency security updates
- Additional privacy-preserving use cases

## Conclusion

DataShadow Web demonstrates how browser-first architecture can reduce unnecessary data transmission while maintaining useful application functionality.

By combining local computation, minimal server communication, offline support, and browser-side reconstruction, the project provides a practical demonstration of privacy-first web application design.

## Author

**Sumana**

Computer Science Undergraduate

---

Built with a privacy-first mindset.

**DataShadow Web — Your data, your control.**
