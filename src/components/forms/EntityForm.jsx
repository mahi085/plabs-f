import { useForm } from 'react-hook-form'
import { Button, FormField, Modal, SectionLabel } from '../common/UI.jsx'

function inputProps(field) {
  const props = { ...field }
  // Schema metadata configures the form, and must not reach native inputs.
  for (const key of ['full', 'lookup', 'defaultValue', 'section']) delete props[key]
  return props
}

export default function EntityForm({
  title,
  fields,
  record = {},
  onSave,
  onClose,
  wide = false,
  children,
  description,
}) {
  const defaults = Object.fromEntries(
    fields
      .filter((f) => f.name)
      .map((f) => [
        f.name,
        f.defaultValue ??
          (f.options
            ? typeof f.options[0] === 'string'
              ? f.options[0]
              : f.options[0]?.value
            : ''),
      ]),
  )
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { ...defaults, ...record } })
  return (
    <Modal title={title} description={description} onClose={onClose} wide={wide}>
      <form onSubmit={handleSubmit((values) => onSave({ ...record, ...values }))}>
        <div className="form-grid">
          {fields.map((field, i) =>
            field.section ? (
              <SectionLabel key={i}>{field.section}</SectionLabel>
            ) : (
              <FormField
                key={field.name}
                {...inputProps(field)}
                register={register}
                errors={errors}
                className={field.full ? 'span-2' : ''}
              />
            ),
          )}
        </div>
        {children}
        <div className="form-footer">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  )
}
