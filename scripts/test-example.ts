import { DesensitizationTool } from '../src';
import * as path from 'path';

async function testExample() {
  console.log('Testing desensitization with example document...\n');
  
  const tool = new DesensitizationTool();
  const exampleTaskDir = path.join(process.cwd(), 'examples');
  
  try {
    console.log('Executing task from examples/sample-requirement.yaml...');
    await tool.executeTask(exampleTaskDir);
    
    console.log('\n✓ Example task completed successfully!');
    console.log('\nCheck the results:');
    console.log('  - Preview: examples/preview/');
    console.log('  - Logs: examples/execution.log');
    console.log('\nCompare:');
    console.log('  - Original: examples/sample-input.md');
    console.log('  - Expected: examples/expected-output.md');
    console.log('  - Actual: examples/preview/sample-input.md');
    
  } catch (error) {
    console.error('Error executing example task:', error);
    process.exit(1);
  }
}

testExample();
