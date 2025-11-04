'use client';

import { type ToasterProps, Toaster as SonnerToaster, toast as sonnerToast } from 'sonner';

export const toast = sonnerToast;

export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      theme="system"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast: 'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground hover:group-[.toast]:bg-primary/90',
          cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
          success: 'group-[.toast]:!bg-success group-[.toast]:!text-success-foreground group-[.toast]:!border-success',
          error: 'group-[.toast]:!bg-danger group-[.toast]:!text-danger-foreground group-[.toast]:!border-danger',
          warning: 'group-[.toast]:!bg-warning group-[.toast]:!text-warning-foreground group-[.toast]:!border-warning',
          info: 'group-[.toast]:!bg-info group-[.toast]:!text-info-foreground group-[.toast]:!border-info'
        }
      }}
      {...props}
    />
  );
}
