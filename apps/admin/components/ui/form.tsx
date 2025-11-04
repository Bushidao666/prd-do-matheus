'use client';

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import {
  Controller,
  type ControllerProps,
  type FieldValues,
  FormProvider,
  useFormContext
} from "react-hook-form";
import { cn } from "@/lib/utils";
import { Label } from "./label";

export const Form = FormProvider;

const FormFieldContext = React.createContext<
  { name: string } | undefined
>(undefined);

const FormItemContext = React.createContext<
  { id: string } | undefined
>(undefined);

// FIX: Use FieldValues from react-hook-form instead of Record<string, any> for better type safety
export type FormFieldProps<TFieldValues extends FieldValues> =
  ControllerProps<TFieldValues>;

export function FormField<TFieldValues extends FieldValues>(
  props: FormFieldProps<TFieldValues>
) {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  );
}

export interface FormItemProps
  extends React.HTMLAttributes<HTMLDivElement> {}

export const FormItem = React.forwardRef<HTMLDivElement, FormItemProps>(
  ({ className, ...props }, ref) => {
    const id = React.useId();

    return (
      <FormItemContext.Provider value={{ id }}>
        <div ref={ref} className={cn("space-y-2", className)} {...props} />
      </FormItemContext.Provider>
    );
  }
);
FormItem.displayName = 'FormItem';

export function FormLabel({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Label>) {
  const fieldContext = React.useContext(FormFieldContext);
  const itemContext = React.useContext(FormItemContext);
  const formContext = useFormContext();
  const id = itemContext?.id;

  const composed = cn("font-display font-medium", className);
  if (!fieldContext || !id) {
    return (
      <Label className={composed} {...props}>
        {children}
      </Label>
    );
  }

  const error = formContext.formState.errors[fieldContext.name];
  return (
    <Label
      htmlFor={id}
      data-error={error ? "" : undefined}
      aria-invalid={error ? "true" : undefined}
      className={cn(
        composed,
        error ? "text-danger" : undefined
      )}
      {...props}
    >
      {children}
    </Label>
  );
}

export interface FormDescriptionProps
  extends React.HTMLAttributes<HTMLParagraphElement> {}

export function FormDescription({
  className,
  ...props
}: FormDescriptionProps) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)} {...props} />
  );
}

export interface FormMessageProps
  extends React.HTMLAttributes<HTMLParagraphElement> {}

export function FormMessage({
  className,
  children,
  ...props
}: FormMessageProps) {
  const formMessageId = React.useId();
  const fieldContext = React.useContext(FormFieldContext);
  const itemContext = React.useContext(FormItemContext);
  const formContext = useFormContext();
  const error = fieldContext
    ? formContext.formState.errors[fieldContext.name]
    : undefined;
  const body = error
    ? String(error.message ?? "Campo inválido.")
    : children;
  if (!body) return null;
  return (
    <p
      id={itemContext?.id ? `${itemContext.id}-description` : formMessageId}
      className={cn("text-xs font-medium text-red-600", className)}
      {...props}
    >
      {body}
    </p>
  );
}

export interface FormControlProps
  extends React.HTMLAttributes<HTMLDivElement> {}

export const FormControl = React.forwardRef<HTMLDivElement, FormControlProps>(
  ({ className, children, ...props }, ref) => {
    const itemContext = React.useContext(FormItemContext);
    const fieldContext = React.useContext(FormFieldContext);
    const formContext = useFormContext();

    const error = fieldContext
      ? formContext.formState.errors[fieldContext.name]
      : undefined;

    // FIX: Add WCAG accessibility - inject aria-describedby and aria-invalid into child inputs
    const child = React.isValidElement(children)
      ? React.cloneElement(children as React.ReactElement, {
          id: (children as React.ReactElement).props.id ?? itemContext?.id,
          'aria-describedby': itemContext?.id ? `${itemContext.id}-description` : undefined,
          'aria-invalid': error ? 'true' : 'false',
        })
      : children;

    return (
      <div
        ref={ref}
        className={cn("flex flex-col space-y-2", className)}
        {...(itemContext?.id
          ? { id: `${itemContext.id}-control` }
          : undefined)}
        {...props}
      >
        {child}
      </div>
    );
  }
);

FormControl.displayName = "FormControl";

export interface FormControlSlotProps {
  children: React.ReactNode;
}

export function FormControlSlot({ children }: FormControlSlotProps) {
  const itemContext = React.useContext(FormItemContext);
  const fieldContext = React.useContext(FormFieldContext);
  const formContext = useFormContext();

  const error = fieldContext
    ? formContext.formState.errors[fieldContext.name]
    : undefined;

  const child = React.isValidElement(children)
    ? React.cloneElement(children as React.ReactElement, {
        id: (children as React.ReactElement).props.id ?? itemContext?.id,
        'aria-describedby': itemContext?.id ? `${itemContext.id}-description` : undefined,
        'aria-invalid': error ? 'true' : 'false'
      })
    : children;
  return <>{child}</>;
}

export interface FormFieldControlProps {
  children: React.ReactNode;
}

export function FormFieldControl({ children }: FormFieldControlProps) {
  const child = React.isValidElement(children)
    ? React.cloneElement(children as React.ReactElement, {
        className: cn(
          (children as React.ReactElement).props.className
        )
      })
    : children;
  return <Slot>{child}</Slot>;
}
