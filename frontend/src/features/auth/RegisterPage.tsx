import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Field, Input } from '../../components/ui/Field';
import { useAuth } from '../../hooks/useAuth';
import { errorMessage } from '../../lib/api';
import { registerSchema, type RegisterValues } from '../../schemas';

export function RegisterPage() {
  const { register: registerAccount, logout } = useAuth();
  const navigate = useNavigate();
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' }
  });

  const onSubmit = async (values: RegisterValues) => {
    try {
      await registerAccount.mutateAsync(values);
      await logout.mutateAsync().catch(() => undefined);
      setSuccess(true);
      window.setTimeout(
        () => navigate('/login', { replace: true, state: { notice: 'Your account has been created. Please sign in.' } }),
        800
      );
    } catch {
      void 0;
    }
  };

  return (
    <Card>
      <CardBody className="p-6 sm:p-8">
        <h1 className="text-2xl font-black tracking-tight text-brand-950">Create your account</h1>
        <p className="mt-1 text-sm text-ink-muted">Residents can request a zone after signing up.</p>

        {registerAccount.isError && (
          <div role="alert" className="mt-5 flex gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            {errorMessage(registerAccount.error)}
          </div>
        )}

        {success && (
          <div role="status" className="mt-5 flex gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-800">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            Your account has been created. Redirecting to sign in...
          </div>
        )}

        <form noValidate onSubmit={handleSubmit((values) => void onSubmit(values))} className="mt-6 space-y-4">
          <Field label="Full name" htmlFor="register-name" error={errors.fullName?.message}>
            <Input id="register-name" autoComplete="name" invalid={Boolean(errors.fullName)} {...register('fullName')} />
          </Field>
          <Field label="Email" htmlFor="register-email" error={errors.email?.message}>
            <Input id="register-email" type="email" autoComplete="email" invalid={Boolean(errors.email)} {...register('email')} />
          </Field>
          <Field label="Password" htmlFor="register-password" error={errors.password?.message} hint="At least 8 characters.">
            <Input id="register-password" type="password" autoComplete="new-password" invalid={Boolean(errors.password)} {...register('password')} />
          </Field>
          <Field label="Confirm password" htmlFor="register-confirm" error={errors.confirmPassword?.message}>
            <Input id="register-confirm" type="password" autoComplete="new-password" invalid={Boolean(errors.confirmPassword)} {...register('confirmPassword')} />
          </Field>
          <Button type="submit" className="w-full" loading={registerAccount.isPending} disabled={success}>
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-brand-900 hover:underline">
            Sign in
          </Link>
        </p>
      </CardBody>
    </Card>
  );
}
