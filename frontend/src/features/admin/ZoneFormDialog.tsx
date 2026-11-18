import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Textarea } from '../../components/ui/Field';
import { useZoneAdmin } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';
import { zoneSchema, type ZoneValues } from '../../schemas';
import type { Zone } from '../../types/api';

interface Props {
  zone: Zone | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ZoneFormDialog({ zone, onClose, onSuccess }: Props) {
  const { create, update } = useZoneAdmin();
  const mutation = zone ? update : create;

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<ZoneValues>({
    resolver: zodResolver(zoneSchema),
    defaultValues: {
      name: zone?.name ?? '',
      description: zone?.description ?? '',
      addressLabel: zone?.addressLabel ?? ''
    }
  });

  const onSubmit = async (values: ZoneValues) => {
    try {
      const input = {
        name: values.name,
        description: values.description || null,
        addressLabel: values.addressLabel || null
      };

      if (zone) {
        await update.mutateAsync({ id: zone.id, input });
      } else {
        await create.mutateAsync(input);
      }

      onSuccess(zone ? 'Zone updated' : 'Zone created');
      onClose();
    } catch {
      void 0;
    }
  };

  return (
    <Dialog
      open
      title={zone ? 'Edit zone' : 'Create zone'}
      description={zone ? 'Update the zone details below.' : 'Add a new collection zone to the directory.'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="zone-form" loading={mutation.isPending}>Save zone</Button>
        </>
      }
    >
      {mutation.isError && (
        <div role="alert" className="mb-4 flex gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {errorMessage(mutation.error)}
        </div>
      )}
      <form id="zone-form" noValidate onSubmit={handleSubmit((values) => void onSubmit(values))} className="space-y-4">
        <Field label="Zone name" htmlFor="zone-name" error={errors.name?.message}>
          <Input id="zone-name" invalid={Boolean(errors.name)} {...register('name')} />
        </Field>
        <Field label="Description" htmlFor="zone-description" error={errors.description?.message}>
          <Textarea id="zone-description" invalid={Boolean(errors.description)} {...register('description')} />
        </Field>
        <Field label="Address label" htmlFor="zone-address" error={errors.addressLabel?.message}>
          <Input id="zone-address" invalid={Boolean(errors.addressLabel)} {...register('addressLabel')} />
        </Field>
      </form>
    </Dialog>
  );
}
