import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select, Textarea } from '../../components/ui/Field';
import { useTruckAdmin } from '../../hooks/useTrucks';
import { errorMessage } from '../../lib/api';
import { truckSchema, type TruckValues } from '../../schemas';
import type { Truck } from '../../types/api';

interface Props {
  truck: Truck | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function TruckFormDialog({ truck, onClose, onSuccess }: Props) {
  const { create, update } = useTruckAdmin();
  const mutation = truck ? update : create;

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<TruckValues>({
    resolver: zodResolver(truckSchema),
    defaultValues: {
      fleetCode: truck?.fleetCode ?? '',
      registrationNumber: truck?.registrationNumber ?? '',
      displayName: truck?.displayName ?? '',
      status: truck?.status ?? 'AVAILABLE',
      capacity: truck?.capacity ?? '',
      notes: truck?.notes ?? ''
    }
  });

  const onSubmit = async (values: TruckValues) => {
    try {
      const input = {
        fleetCode: values.fleetCode,
        registrationNumber: values.registrationNumber,
        displayName: values.displayName || null,
        status: values.status,
        capacity: values.capacity === '' || values.capacity === undefined ? null : Number(values.capacity),
        notes: values.notes || null
      };

      if (truck) {
        await update.mutateAsync({ id: truck.id, input });
      } else {
        await create.mutateAsync(input);
      }

      onSuccess(truck ? 'Truck updated' : 'Truck registered');
      onClose();
    } catch {
      void 0;
    }
  };

  return (
    <Dialog
      open
      title={truck ? 'Edit truck' : 'Register truck'}
      description={truck ? 'Update the fleet record below.' : 'Add a waste collection truck to the fleet.'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="truck-form" loading={mutation.isPending}>Save truck</Button>
        </>
      }
    >
      {mutation.isError && (
        <div role="alert" className="mb-4 flex gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {errorMessage(mutation.error)}
        </div>
      )}
      <form id="truck-form" noValidate onSubmit={handleSubmit((values) => void onSubmit(values))} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fleet code" htmlFor="truck-fleet" error={errors.fleetCode?.message}>
            <Input id="truck-fleet" invalid={Boolean(errors.fleetCode)} {...register('fleetCode')} />
          </Field>
          <Field label="Registration number" htmlFor="truck-reg" error={errors.registrationNumber?.message}>
            <Input id="truck-reg" invalid={Boolean(errors.registrationNumber)} {...register('registrationNumber')} />
          </Field>
        </div>
        <Field label="Display name" htmlFor="truck-name" error={errors.displayName?.message}>
          <Input id="truck-name" invalid={Boolean(errors.displayName)} {...register('displayName')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="truck-status" error={errors.status?.message}>
            <Select id="truck-status" {...register('status')}>
              <option value="AVAILABLE">Available</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
          </Field>
          <Field label="Capacity" htmlFor="truck-capacity" error={errors.capacity?.message as string | undefined}>
            <Input id="truck-capacity" type="number" min="1" invalid={Boolean(errors.capacity)} {...register('capacity')} />
          </Field>
        </div>
        <Field label="Notes" htmlFor="truck-notes" error={errors.notes?.message}>
          <Textarea id="truck-notes" invalid={Boolean(errors.notes)} {...register('notes')} />
        </Field>
      </form>
    </Dialog>
  );
}
