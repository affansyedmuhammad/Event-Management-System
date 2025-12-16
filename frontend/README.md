# Terrapin Events Management System
## Frontend Application

**Version:** 1.0  
**Framework:** Next.js 14+  
**Language:** TypeScript  
**UI Library:** shadcn/ui + Tailwind CSS

---

## Directory Structure

```
frontend/
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (auth)/           # Authentication routes
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── forgot-password/
│   │   ├── (dashboard)/      # Protected dashboard routes
│   │   │   ├── events/       # Event browsing and details
│   │   │   ├── calendar/     # Calendar views
│   │   │   ├── my-events/    # User registrations
│   │   │   ├── create-event/ # Event creation
│   │   │   └── admin/        # Admin dashboard
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # Homepage
│   ├── components/           # React components
│   │   ├── ui/              # shadcn/ui components
│   │   ├── events/          # Event-related components
│   │   ├── registration/    # Registration flow components
│   │   ├── notifications/   # Notification components
│   │   ├── calendar/        # Calendar components
│   │   └── admin/           # Admin panel components
│   ├── hooks/               # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── useEvents.ts
│   │   ├── useRegistrations.ts
│   │   └── useNotifications.ts
│   ├── lib/                 # Utility libraries
│   │   ├── api/            # API client
│   │   ├── auth/           # Authentication utilities
│   │   ├── graphql/        # GraphQL queries/mutations
│   │   └── utils.ts        # Helper functions
│   ├── types/              # TypeScript type definitions
│   │   ├── event.ts
│   │   ├── registration.ts
│   │   ├── user.ts
│   │   └── notification.ts
│   ├── styles/             # Global styles
│   │   └── globals.css
│   └── middleware.ts       # Next.js middleware (auth)
├── public/                 # Static assets
│   ├── images/
│   ├── icons/
│   └── fonts/
├── __tests__/             # Tests
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── next.config.ts        # Next.js configuration
├── tailwind.config.ts    # Tailwind CSS configuration
├── tsconfig.json         # TypeScript configuration
└── package.json          # Dependencies
```

---

## Features

### User Features
- ✅ Event discovery and search
- ✅ Calendar visualization (month, week, day, agenda)
- ✅ Event registration and waitlist
- ✅ QR code display for check-in
- ✅ Notification center
- ✅ User dashboard

### Organizer Features
- ✅ Event creation and management
- ✅ Registration list viewing
- ✅ Attendee check-in
- ✅ Event analytics

### Admin Features
- ✅ Event approval workflow
- ✅ User management
- ✅ System analytics
- ✅ Report generation

---

## Development

### Prerequisites
- Node.js 20.x
- npm or yarn
- AWS Amplify CLI (optional)

### Setup

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.local.example .env.local
# Edit .env.local with your API endpoints

# Run development server
npm run dev

# Open http://localhost:3000
```

### Environment Variables

```bash
# .env.local
NEXT_PUBLIC_AWS_REGION=us-east-1
NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-east-1_s4tyhhMXx
NEXT_PUBLIC_COGNITO_CLIENT_ID=<your-client-id>
NEXT_PUBLIC_APPSYNC_URL=https://uthe6gs26bcrbh2vueld5ga4ke.appsync-api.us-east-1.amazonaws.com/graphql
NEXT_PUBLIC_APPSYNC_API_KEY=<your-api-key>
```

---

## Key Technologies

### Next.js 14+
- App Router for file-based routing
- Server Components for better performance
- API Routes for backend integration
- Image optimization

### Tailwind CSS
- Utility-first CSS framework
- Custom design system
- Responsive design
- Dark mode support

### shadcn/ui
- High-quality React components
- Accessible by default
- Customizable with Tailwind
- Based on Radix UI

### React Big Calendar
- Full-featured calendar component
- Multiple view modes
- Drag-and-drop support
- Event customization

### AWS Amplify
- Authentication (Cognito)
- GraphQL API client
- File storage (S3)

---

## Component Library

### UI Components (`/components/ui`)

Base components from shadcn/ui:
- Button
- Card
- Dialog
- Dropdown Menu
- Form
- Input
- Select
- Table
- Toast
- Tooltip

### Feature Components

#### EventCard
Event display card with quick actions.

```tsx
<EventCard
  event={event}
  onRegister={handleRegister}
  onShare={handleShare}
/>
```

#### EventCalendar
Interactive calendar with event visualization.

```tsx
<EventCalendar
  events={events}
  view="month"
  onSelectEvent={handleSelectEvent}
  onNavigate={handleNavigate}
/>
```

#### RegistrationFlow
Multi-step registration process.

```tsx
<RegistrationFlow
  eventId={eventId}
  onComplete={handleComplete}
  onCancel={handleCancel}
/>
```

#### NotificationBell
Notification center with badge.

```tsx
<NotificationBell
  notifications={notifications}
  unreadCount={unreadCount}
  onMarkAsRead={handleMarkAsRead}
/>
```

---

## State Management

### React Context

```tsx
// Auth Context
const { user, isLoading, signIn, signOut } = useAuth();

// Notifications Context
const { notifications, unreadCount, markAsRead } = useNotifications();
```

### Custom Hooks

```tsx
// Fetch events
const { events, loading, error, refetch } = useEvents({
  filter: { category: 'TECH' }
});

// Manage registrations
const { register, cancel, myRegistrations } = useRegistrations();
```

---

## Routing

### Public Routes
- `/` - Homepage
- `/login` - Login page
- `/register` - Registration page
- `/events` - Public event listing
- `/events/[id]` - Event details

### Protected Routes
- `/dashboard` - User dashboard
- `/my-events` - User registrations
- `/calendar` - Calendar view
- `/create-event` - Event creation (Organizers)
- `/admin/*` - Admin panel (Admins)

### Middleware
```typescript
// src/middleware.ts
export function middleware(request: NextRequest) {
  // Check authentication
  // Verify roles
  // Redirect if needed
}
```

---

## Forms

### React Hook Form + Zod

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const eventSchema = z.object({
  title: z.string().min(5).max(100),
  description: z.string().min(20),
  startDateTime: z.string().datetime(),
  capacity: z.number().int().positive(),
});

function CreateEventForm() {
  const form = useForm({
    resolver: zodResolver(eventSchema),
  });

  const onSubmit = async (data) => {
    await createEvent(data);
  };

  return <form onSubmit={form.handleSubmit(onSubmit)}>...</form>;
}
```

---

## API Integration

### GraphQL Client

```typescript
import { API } from '@aws-amplify/api';
import { listEvents } from '@/lib/graphql/queries';

// Fetch events
const { data } = await API.graphql({
  query: listEvents,
  variables: { limit: 20 }
});

// With authentication
const { data } = await API.graphql({
  query: createEvent,
  variables: { input: eventData },
  authMode: 'AMAZON_COGNITO_USER_POOLS'
});
```

---

## Styling

### Tailwind Configuration

```typescript
// tailwind.config.ts
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: '#dc143c',  // Maryland Red
        secondary: '#ffd520', // Maryland Gold
      },
    },
  },
};
```

### Global Styles

```css
/* src/styles/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  h1 { @apply text-4xl font-bold; }
  h2 { @apply text-3xl font-semibold; }
}

@layer components {
  .btn-primary {
    @apply bg-primary text-white px-4 py-2 rounded;
  }
}
```

---

## Testing

### Unit Tests
```bash
npm run test:unit
```

### Integration Tests
```bash
npm run test:integration
```

### E2E Tests (Playwright)
```bash
npm run test:e2e
```

### Test Structure

```typescript
// __tests__/unit/components/EventCard.test.tsx
import { render, screen } from '@testing-library/react';
import EventCard from '@/components/events/EventCard';

describe('EventCard', () => {
  it('renders event information', () => {
    const event = { title: 'Tech Talk', ... };
    render(<EventCard event={event} />);
    expect(screen.getByText('Tech Talk')).toBeInTheDocument();
  });
});
```

---

## Build & Deployment

### Build

```bash
# Production build
npm run build

# Check build size
npm run analyze
```

### Deploy

```bash
# Deploy to S3 + CloudFront
npm run deploy:dev

# Deploy to production
npm run deploy:prod
```

---

## Performance Optimization

### Image Optimization
```tsx
import Image from 'next/image';

<Image
  src="/event-image.jpg"
  alt="Event"
  width={800}
  height={600}
  priority
/>
```

### Code Splitting
```tsx
import dynamic from 'next/dynamic';

const AdminPanel = dynamic(() => import('@/components/admin/AdminPanel'), {
  loading: () => <Spinner />,
  ssr: false
});
```

### Caching
```typescript
// Cache API responses
const events = await fetch('/api/events', {
  next: { revalidate: 60 } // ISR every 60 seconds
});
```

---

## Accessibility

- Semantic HTML
- ARIA labels
- Keyboard navigation
- Screen reader support
- Focus management
- Color contrast (WCAG AA)

```tsx
<button
  aria-label="Register for event"
  aria-describedby="event-title"
>
  Register
</button>
```

---

## Troubleshooting

### Common Issues

**Hydration Errors:**
```tsx
// Use suppressHydrationWarning for client-only content
<div suppressHydrationWarning>
  {typeof window !== 'undefined' && <ClientComponent />}
</div>
```

**Authentication Issues:**
```bash
# Clear Amplify cache
rm -rf node_modules/.cache
npm run dev
```

**Build Errors:**
```bash
# Clear Next.js cache
rm -rf .next
npm run build
```

---

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

---

## Contributing

1. Create feature branch
2. Write tests
3. Ensure linting passes: `npm run lint`
4. Submit pull request

---

## Support

**Issues:** [GitHub Issues](https://github.com/your-org/terrapin-events/issues)  
**Documentation:** [/docs](/docs)  
**Email:** frontend-team@tems.umd.edu

---

**Version:** 1.0  
**Last Updated:** December 6, 2025  
**Maintained By:** Frontend Team
