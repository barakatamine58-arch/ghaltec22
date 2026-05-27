CREATE TABLE livestock_registry (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  serial_number VARCHAR(64) NOT NULL UNIQUE,
  owner_name VARCHAR(255) NOT NULL,
  livestock_type VARCHAR(32) NOT NULL,
  breed VARCHAR(64),
  age_label VARCHAR(64),
  province_code VARCHAR(32),
  official_tagged_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE market_declarations (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  serial_number VARCHAR(64) NOT NULL,
  declaration_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  declared_price NUMERIC(10,2) NOT NULL,
  ministry_reference_price NUMERIC(10,2) NOT NULL,
  declared_by VARCHAR(255) NOT NULL,
  market_code VARCHAR(64) NOT NULL,
  qr_payload TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'declared',
  CONSTRAINT fk_market_serial FOREIGN KEY (serial_number) REFERENCES livestock_registry(serial_number)
);

CREATE TABLE livestock_sales (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  serial_number VARCHAR(64) NOT NULL,
  sold_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sold_by VARCHAR(255) NOT NULL,
  sold_to VARCHAR(255) NOT NULL,
  market_code VARCHAR(64) NOT NULL,
  sale_price NUMERIC(10,2) NOT NULL,
  ownership_transferred BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_sales_serial FOREIGN KEY (serial_number) REFERENCES livestock_registry(serial_number)
);

CREATE TABLE resale_lockouts (
  serial_number VARCHAR(64) PRIMARY KEY,
  locked_until TIMESTAMP NOT NULL,
  last_sale_id BIGINT NOT NULL,
  reason VARCHAR(255) NOT NULL DEFAULT 'anti_speculation_7_days',
  CONSTRAINT fk_lockout_sale FOREIGN KEY (last_sale_id) REFERENCES livestock_sales(id)
);

CREATE OR REPLACE FUNCTION block_redeclaration_if_locked()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM resale_lockouts
    WHERE serial_number = NEW.serial_number
      AND locked_until > CURRENT_TIMESTAMP
  ) THEN
    RAISE EXCEPTION 'عفواً، هاد الرقم التسلسلي مبيوع دابا ومبلكي لمدة سيمانة لحماية السوق';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_block_redeclaration
BEFORE INSERT ON market_declarations
FOR EACH ROW
EXECUTE FUNCTION block_redeclaration_if_locked();

CREATE OR REPLACE FUNCTION apply_sale_lockout()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO resale_lockouts (serial_number, locked_until, last_sale_id)
  VALUES (NEW.serial_number, NEW.sold_at + INTERVAL '7 days', NEW.id)
  ON CONFLICT (serial_number)
  DO UPDATE SET
    locked_until = EXCLUDED.locked_until,
    last_sale_id = EXCLUDED.last_sale_id,
    reason = 'anti_speculation_7_days';

  UPDATE market_declarations
  SET status = 'sold'
  WHERE serial_number = NEW.serial_number
    AND status <> 'sold';

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_apply_sale_lockout
AFTER INSERT ON livestock_sales
FOR EACH ROW
EXECUTE FUNCTION apply_sale_lockout();