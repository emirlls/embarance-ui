import { Toaster } from 'sonner';

/**
 * Where the application's notices appear. Top centre: page actions such as "Complete review" sit at the top right,
 * and a notice there would cover the button just pressed.
 */
export function Notifications() {
  return <Toaster position="top-center" richColors closeButton />;
}
