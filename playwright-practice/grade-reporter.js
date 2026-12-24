import { writeFileSync } from 'node:fs';

function failedAssertion(step) {
  return (step.category === 'expect' && step.error) || step.steps.some(failedAssertion);
}

export default class GradeReporter {
  tests = [];
  errors = [];

  onTestEnd(test, result) {
    this.tests.push({
      id: test.id,
      title: test.title,
      status: test.expectedStatus === 'passed' ? result.status : 'unexpected expectation',
      assertion: result.steps.some(failedAssertion),
    });
  }

  onError(error) {
    this.errors.push(error.message);
  }

  onEnd({ status }) {
    writeFileSync(process.env.GRADE_FILE, JSON.stringify({
      status, tests: this.tests, errors: this.errors,
    }));
  }
}
