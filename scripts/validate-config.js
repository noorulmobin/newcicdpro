#!/usr/bin/env node

/**
 * Configuration Validation Script
 * 
 * This script demonstrates how Configuration as Code enables automated validation
 * of configuration files before they are deployed.
 * 
 * Usage: node scripts/validate-config.js [environment]
 * Example: node scripts/validate-config.js development
 */

const fs = require('fs');
const path = require('path');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

// Validation rules
const validationRules = {
  required: [
    'NODE_ENV',
    'PORT',
    'APP_VERSION'
  ],
  database: [
    'DB_HOST',
    'DB_PORT',
    'DB_NAME'
  ],
  security: [
    'JWT_SECRET',
    'SESSION_SECRET'
  ],
  featureFlags: [
    'FEATURE_DARK_MODE',
    'FEATURE_ANALYTICS',
    'FEATURE_NOTIFICATIONS'
  ]
};

// Environment-specific rules
const environmentRules = {
  development: {
    allowedLogLevels: ['debug', 'info', 'warn', 'error'],
    maxRateLimit: 10000,
    allowedTimeout: 60000
  },
  staging: {
    allowedLogLevels: ['info', 'warn', 'error'],
    maxRateLimit: 1000,
    allowedTimeout: 30000
  },
  production: {
    allowedLogLevels: ['warn', 'error'],
    maxRateLimit: 100,
    allowedTimeout: 15000
  }
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(message) {
  log(`\n${colors.bright}${colors.cyan}${'='.repeat(60)}${colors.reset}`);
  log(`${colors.bright}${colors.cyan}${message}${colors.reset}`);
  log(`${colors.bright}${colors.cyan}${'='.repeat(60)}${colors.reset}`);
}

function logSection(message) {
  log(`\n${colors.bright}${colors.blue}${message}${colors.reset}`);
  log(`${colors.blue}${'-'.repeat(message.length)}${colors.reset}`);
}

function validateEnvironment(env) {
  const configPath = path.join(__dirname, '..', 'configs', `${env}.env`);
  
  if (!fs.existsSync(configPath)) {
    log(`❌ Configuration file not found: ${configPath}`, 'red');
    return false;
  }

  logSection(`Validating ${env} environment configuration`);
  
  // Read and parse configuration file
  const content = fs.readFileSync(configPath, 'utf8');
  const config = {};
  
  content.split('\n').forEach(line => {
    line = line.trim();
    if (line && !line.startsWith('#')) {
      const [key, value] = line.split('=');
      if (key && value) {
        config[key.trim()] = value.trim();
      }
    }
  });

  let isValid = true;
  const issues = [];

  // Validate required fields
  logSection('Required Fields Validation');
  validationRules.required.forEach(field => {
    if (config[field]) {
      log(`✅ ${field}: ${config[field]}`, 'green');
    } else {
      log(`❌ ${field}: Missing`, 'red');
      issues.push(`Missing required field: ${field}`);
      isValid = false;
    }
  });

  // Validate database configuration
  logSection('Database Configuration Validation');
  validationRules.database.forEach(field => {
    if (config[field]) {
      log(`✅ ${field}: ${config[field]}`, 'green');
    } else {
      log(`❌ ${field}: Missing`, 'red');
      issues.push(`Missing database field: ${field}`);
      isValid = false;
    }
  });

  // Validate security configuration
  logSection('Security Configuration Validation');
  validationRules.security.forEach(field => {
    if (config[field]) {
      if (config[field].startsWith('${') && config[field].endsWith('}')) {
        log(`✅ ${field}: Using environment variable`, 'green');
      } else if (env === 'development' && config[field].includes('dev_')) {
        log(`✅ ${field}: Development secret`, 'green');
      } else if (env === 'production' && config[field].startsWith('${')) {
        log(`✅ ${field}: Production secret (secure)`, 'green');
      } else {
        log(`⚠️  ${field}: Potentially insecure value`, 'yellow');
        issues.push(`Potentially insecure value for: ${field}`);
      }
    } else {
      log(`❌ ${field}: Missing`, 'red');
      issues.push(`Missing security field: ${field}`);
      isValid = false;
    }
  });

  // Validate feature flags
  logSection('Feature Flags Validation');
  validationRules.featureFlags.forEach(field => {
    if (config[field]) {
      const value = config[field].toLowerCase();
      if (value === 'true' || value === 'false') {
        log(`✅ ${field}: ${config[field]}`, 'green');
      } else {
        log(`❌ ${field}: Invalid boolean value: ${config[field]}`, 'red');
        issues.push(`Invalid boolean value for ${field}: ${config[field]}`);
        isValid = false;
      }
    } else {
      log(`❌ ${field}: Missing`, 'red');
      issues.push(`Missing feature flag: ${field}`);
      isValid = false;
    }
  });

  // Environment-specific validation
  logSection('Environment-Specific Validation');
  const rules = environmentRules[env];
  if (rules) {
    // Validate log level
    if (config.LOG_LEVEL) {
      if (rules.allowedLogLevels.includes(config.LOG_LEVEL)) {
        log(`✅ LOG_LEVEL: ${config.LOG_LEVEL} (allowed for ${env})`, 'green');
      } else {
        log(`❌ LOG_LEVEL: ${config.LOG_LEVEL} (not allowed for ${env})`, 'red');
        issues.push(`LOG_LEVEL ${config.LOG_LEVEL} not allowed in ${env} environment`);
        isValid = false;
      }
    }

    // Validate rate limit
    if (config.API_RATE_LIMIT) {
      const rateLimit = parseInt(config.API_RATE_LIMIT);
      if (rateLimit <= rules.maxRateLimit) {
        log(`✅ API_RATE_LIMIT: ${rateLimit} (within ${env} limit: ${rules.maxRateLimit})`, 'green');
      } else {
        log(`❌ API_RATE_LIMIT: ${rateLimit} (exceeds ${env} limit: ${rules.maxRateLimit})`, 'red');
        issues.push(`API_RATE_LIMIT ${rateLimit} exceeds ${env} limit ${rules.maxRateLimit}`);
        isValid = false;
      }
    }

    // Validate timeout
    if (config.API_TIMEOUT) {
      const timeout = parseInt(config.API_TIMEOUT);
      if (timeout <= rules.allowedTimeout) {
        log(`✅ API_TIMEOUT: ${timeout} (within ${env} limit: ${rules.allowedTimeout})`, 'green');
      } else {
        log(`❌ API_TIMEOUT: ${timeout} (exceeds ${env} limit: ${rules.allowedTimeout})`, 'red');
        issues.push(`API_TIMEOUT ${timeout} exceeds ${env} limit ${rules.allowedTimeout}`);
        isValid = false;
      }
    }
  }

  // Summary
  logSection('Validation Summary');
  if (isValid) {
    log(`✅ ${env} configuration is valid!`, 'green');
  } else {
    log(`❌ ${env} configuration has ${issues.length} issue(s):`, 'red');
    issues.forEach(issue => log(`   • ${issue}`, 'red'));
  }

  return { isValid, issues, config };
}

function main() {
  const args = process.argv.slice(2);
  const environment = args[0] || 'development';

  logHeader('Configuration as Code - Validation Script');
  log(`Validating configuration for environment: ${colors.bright}${environment}${colors.reset}`);

  // Validate single environment
  if (environment && environment !== 'all') {
    const result = validateEnvironment(environment);
    process.exit(result.isValid ? 0 : 1);
  }

  // Validate all environments
  if (environment === 'all') {
    logSection('Validating All Environments');
    
    const environments = ['development', 'staging', 'production'];
    let allValid = true;
    const allIssues = [];

    environments.forEach(env => {
      const result = validateEnvironment(env);
      if (!result.isValid) {
        allValid = false;
        allIssues.push(...result.issues.map(issue => `[${env}] ${issue}`));
      }
    });

    logSection('Overall Validation Summary');
    if (allValid) {
      log(`✅ All environment configurations are valid!`, 'green');
    } else {
      log(`❌ Found ${allIssues.length} issue(s) across all environments:`, 'red');
      allIssues.forEach(issue => log(`   • ${issue}`, 'red'));
    }

    process.exit(allValid ? 0 : 1);
  }

  // Show usage
  logSection('Usage');
  log('node scripts/validate-config.js [environment]');
  log('');
  log('Environments:');
  log('  development  - Validate development configuration');
  log('  staging      - Validate staging configuration');
  log('  production   - Validate production configuration');
  log('  all          - Validate all environments');
  log('');
  log('Examples:');
  log('  node scripts/validate-config.js');
  log('  node scripts/validate-config.js development');
  log('  node scripts/validate-config.js all');
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = { validateEnvironment, validationRules, environmentRules }; 