import { maskZipCode } from '../../utils/document.ts'

export type AddressForm = {
  key: string // identifica o item na lista, mesmo antes de ter id
  id?: string
  street: string
  number: string
  complement: string
  district: string
  city: string
  state: string
  zipCode: string
  cityIbgeCode: string
  isPrimary: boolean
}

type TextField = Exclude<keyof AddressForm, 'key' | 'id' | 'isPrimary'>

type Props = {
  address: AddressForm
  index: number
  errors: Record<string, string | undefined>
  onChange: (field: TextField, value: string) => void
  onPrimary: () => void
  onRemove: () => void
}

const STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

export default function AddressFields({ address, index, errors, onChange, onPrimary, onRemove }: Props) {
  const inputId = (field: TextField) => `f-addresses.${index}.${field}`
  const errorOf = (field: TextField) => errors[`addresses.${index}.${field}`]

  const field = (name: TextField, label: string, col: string, maxLength: number, placeholder = '') => (
    <div className={col}>
      <label htmlFor={inputId(name)} className="form-label small text-secondary">{label}</label>
      <input
        id={inputId(name)}
        className={`form-control ${errorOf(name) ? 'is-invalid' : ''}`}
        value={address[name]}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(name, name === 'zipCode' ? maskZipCode(e.target.value) : e.target.value)}
      />
      {errorOf(name) && <div className="invalid-feedback">{errorOf(name)}</div>}
    </div>
  )

  return (
    <div className="address-card mb-3">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <div className="form-check mb-0">
          <input
            id={`f-primary-${address.key}`}
            className="form-check-input"
            type="radio"
            name="primary-address"
            checked={address.isPrimary}
            onChange={onPrimary}
          />
          <label htmlFor={`f-primary-${address.key}`} className="form-check-label small">Endereço principal</label>
        </div>
        <button type="button" className="btn btn-icon danger" title="Remover endereço" aria-label="Remover endereço" onClick={onRemove}>
          <i className="bi bi-trash3" />
        </button>
      </div>
      <div className="row g-3">
        {field('zipCode', 'CEP *', 'col-sm-4', 9, '00000-000')}
        {field('city', 'Cidade *', 'col-8 col-sm-5', 100)}
        <div className="col-4 col-sm-3">
          <label htmlFor={inputId('state')} className="form-label small text-secondary">UF *</label>
          <select
            id={inputId('state')}
            className={`form-select ${errorOf('state') ? 'is-invalid' : ''}`}
            value={address.state}
            onChange={(e) => onChange('state', e.target.value)}
          >
            <option value="">—</option>
            {STATES.map((uf) => <option key={uf}>{uf}</option>)}
          </select>
          {errorOf('state') && <div className="invalid-feedback">{errorOf('state')}</div>}
        </div>
        {field('street', 'Logradouro *', 'col-sm-9', 150)}
        {field('number', 'Número *', 'col-sm-3', 20, 'SN')}
        {field('complement', 'Complemento', 'col-sm-4', 100)}
        {field('district', 'Bairro *', 'col-sm-5', 100)}
        {field('cityIbgeCode', 'Cód. IBGE', 'col-sm-3', 7)}
      </div>
    </div>
  )
}
