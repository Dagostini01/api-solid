export class LateCheckValidationError extends Error {
  constructor() {
    super(
      'Check-in can only be validated up to 20 minutes after it was created.',
    )
  }
}
