/**
 * Validation utilities for Meon DigiLocker SDK
 */

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validate company name
 */
export function validateCompanyName(companyName: string): ValidationResult {
  const errors: string[] = [];

  if (!companyName || typeof companyName !== 'string') {
    errors.push('Company name must be a string');
  } else if (companyName.trim() === '') {
    errors.push('Company name cannot be empty');
  } else if (companyName.trim().length < 2) {
    errors.push('Company name must be at least 2 characters long');
  } else if (companyName.trim().length > 100) {
    errors.push('Company name must be less than 100 characters');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate secret token
 */
export function validateSecretToken(secretToken: string): ValidationResult {
  const errors: string[] = [];

  if (!secretToken || typeof secretToken !== 'string') {
    errors.push('Secret token must be a string');
  } else if (secretToken.trim() === '') {
    errors.push('Secret token cannot be empty');
  } else if (secretToken.trim().length < 10) {
    errors.push('Secret token must be at least 10 characters long');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate org ID
 */
export function validateOrgId(orgId: string): ValidationResult {
  const errors: string[] = [];

  if (!orgId || typeof orgId !== 'string') {
    errors.push('Organization ID must be a string');
  } else if (orgId.trim() === '') {
    errors.push('Organization ID cannot be empty');
  } else if (!/^\d{6}$/.test(orgId.trim())) {
    errors.push('Organization ID must be exactly 6 digits');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate document type
 */
export function validateDoctype(doctype: string): ValidationResult {
  const errors: string[] = [];

  if (!doctype || typeof doctype !== 'string') {
    errors.push('Document type must be a string');
  } else if (doctype.trim() === '') {
    errors.push('Document type cannot be empty');
  } else if (doctype.trim().length < 2) {
    errors.push('Document type must be at least 2 characters long');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate issuer name
 */
export function validateIssuerName(issuerName: string): ValidationResult {
  const errors: string[] = [];

  if (!issuerName || typeof issuerName !== 'string') {
    errors.push('Issuer name must be a string');
  } else if (issuerName.trim() === '') {
    errors.push('Issuer name cannot be empty');
  } else if (issuerName.trim().length < 3) {
    errors.push('Issuer name must be at least 3 characters long');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate document fields
 */
export function validateDocumentFields(
  fields: Array<{ paramname: string; label: string; example?: string }>,
  values: Record<string, string>
): ValidationResult {
  const errors: string[] = [];

  fields.forEach((field) => {
    const value = values[field.paramname];
    
    // If field has example, it's likely required
    if (field.example && (!value || value.trim() === '')) {
      errors.push(`${field.label} is required`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate client token
 */
export function validateClientToken(clientToken: string): ValidationResult {
  const errors: string[] = [];

  if (!clientToken || typeof clientToken !== 'string') {
    errors.push('Client token must be a string');
  } else if (clientToken.trim() === '') {
    errors.push('Client token cannot be empty');
  } else if (clientToken.trim().length < 10) {
    errors.push('Client token appears to be invalid');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate state
 */
export function validateState(state: string): ValidationResult {
  const errors: string[] = [];

  if (!state || typeof state !== 'string') {
    errors.push('State must be a string');
  } else if (state.trim() === '') {
    errors.push('State cannot be empty');
  } else if (state.trim().length < 10) {
    errors.push('State appears to be invalid');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate position parameter
 */
export function validatePosition(position: number): ValidationResult {
  const errors: string[] = [];

  if (typeof position !== 'number' || !Number.isInteger(position)) {
    errors.push('Position must be an integer');
  } else if (position < 0) {
    errors.push('Position must be a non-negative number');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

