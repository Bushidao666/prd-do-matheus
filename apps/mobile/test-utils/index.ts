import { render, RenderOptions } from '@testing-library/react-native';
import { ReactElement } from 'react';

// Create wrapper with providers if needed
function AllTheProviders({ children }: { children: React.ReactNode }) {
  // Add providers here if needed (e.g., NavigationContainer, Context providers)
  // For now, just return children as-is
  return <>{children}</>;
}

function customRender(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { wrapper: AllTheProviders, ...options });
}

// Re-export everything from @testing-library/react-native
export * from '@testing-library/react-native';

// Override render with our custom version
export { customRender as render };
