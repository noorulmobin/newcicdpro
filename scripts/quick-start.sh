#!/bin/bash

# Configuration as Code Demo - Quick Start Script
# This script automates the initial setup and runs the demo

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    local missing_commands=()
    
    if ! command_exists node; then
        missing_commands+=("node")
    fi
    
    if ! command_exists npm; then
        missing_commands+=("npm")
    fi
    
    if ! command_exists docker; then
        missing_commands+=("docker")
    fi
    
    if ! command_exists docker-compose; then
        missing_commands+=("docker-compose")
    fi
    
    if ! command_exists git; then
        missing_commands+=("git")
    fi
    
    if [ ${#missing_commands[@]} -ne 0 ]; then
        print_error "Missing required commands: ${missing_commands[*]}"
        print_status "Please install the missing commands and try again."
        exit 1
    fi
    
    print_success "All prerequisites are installed!"
}

# Function to install dependencies
install_dependencies() {
    print_status "Installing Node.js dependencies..."
    
    if [ ! -f "package.json" ]; then
        print_error "package.json not found. Please run this script from the project root."
        exit 1
    fi
    
    npm install
    
    if [ $? -eq 0 ]; then
        print_success "Dependencies installed successfully!"
    else
        print_error "Failed to install dependencies."
        exit 1
    fi
}

# Function to validate configurations
validate_configurations() {
    print_status "Validating configuration files..."
    
    if [ ! -f "scripts/validate-config.js" ]; then
        print_warning "Configuration validation script not found. Skipping validation."
        return
    fi
    
    # Make the script executable
    chmod +x scripts/validate-config.js
    
    # Validate all environments
    node scripts/validate-config.js all
    
    if [ $? -eq 0 ]; then
        print_success "All configurations are valid!"
    else
        print_warning "Some configuration issues were found. Please review them."
    fi
}

# Function to start the application
start_application() {
    print_status "Starting the application..."
    
    # Check if the app is already running
    if curl -s http://localhost:3000/health >/dev/null 2>&1; then
        print_warning "Application is already running on port 3000"
        return
    fi
    
    # Start the application in the background
    npm start &
    local app_pid=$!
    
    # Wait for the application to start
    print_status "Waiting for application to start..."
    local attempts=0
    local max_attempts=30
    
    while [ $attempts -lt $max_attempts ]; do
        if curl -s http://localhost:3000/health >/dev/null 2>&1; then
            print_success "Application started successfully! (PID: $app_pid)"
            print_status "Health check: http://localhost:3000/health"
            print_status "Configuration: http://localhost:3000/api/config"
            print_status "Demo endpoint: http://localhost:3000/api/demo"
            return
        fi
        
        sleep 1
        attempts=$((attempts + 1))
    done
    
    print_error "Application failed to start within $max_attempts seconds"
    kill $app_pid 2>/dev/null || true
    exit 1
}

# Function to start infrastructure with Docker
start_infrastructure() {
    print_status "Starting infrastructure with Docker Compose..."
    
    if [ ! -f "infrastructure/docker-compose.yml" ]; then
        print_warning "Docker Compose file not found. Skipping infrastructure startup."
        return
    fi
    
    cd infrastructure
    
    # Check if Docker is running
    if ! docker info >/dev/null 2>&1; then
        print_warning "Docker is not running. Please start Docker and try again."
        cd ..
        return
    fi
    
    # Start services
    docker-compose up -d
    
    if [ $? -eq 0 ]; then
        print_success "Infrastructure started successfully!"
        print_status "Services:"
        docker-compose ps
        
        print_status "Access URLs:"
        print_status "  Application: http://localhost:3000"
        print_status "  Prometheus: http://localhost:9090"
        print_status "  Grafana: http://localhost:3001 (admin/admin)"
    else
        print_error "Failed to start infrastructure."
    fi
    
    cd ..
}

# Function to run demo scenarios
run_demo_scenarios() {
    print_status "Running demo scenarios..."
    
    # Wait a moment for services to be ready
    sleep 5
    
    print_status "Demo 1: Health Check"
    if curl -s http://localhost:3000/health >/dev/null 2>&1; then
        print_success "Health check passed!"
        curl -s http://localhost:3000/health | jq '.' 2>/dev/null || curl -s http://localhost:3000/health
    else
        print_error "Health check failed!"
    fi
    
    print_status "Demo 2: Configuration Endpoint"
    if curl -s http://localhost:3000/api/config >/dev/null 2>&1; then
        print_success "Configuration endpoint working!"
        echo "Current configuration:"
        curl -s http://localhost:3000/api/config | jq '.data' 2>/dev/null || curl -s http://localhost:3000/api/config
    else
        print_error "Configuration endpoint failed!"
    fi
    
    print_status "Demo 3: Feature Flags"
    echo "Feature flags in current configuration:"
    curl -s http://localhost:3000/api/config | jq '.data.features' 2>/dev/null || echo "Feature flags information not available"
}

# Function to show project structure
show_project_structure() {
    print_status "Project Structure:"
    echo ""
    tree -I 'node_modules|.git' 2>/dev/null || find . -type f -not -path './node_modules/*' -not -path './.git/*' | head -20
    echo ""
}

# Function to show next steps
show_next_steps() {
    print_status "Next Steps:"
    echo ""
    echo "1. ${GREEN}Explore the project structure${NC}"
    echo "   - Check .github/workflows/ for CI/CD pipelines"
    echo "   - Review configs/ for environment configurations"
    echo "   - Examine infrastructure/ for Docker setup"
    echo ""
    echo "2. ${GREEN}Make configuration changes${NC}"
    echo "   - Edit configs/development.env"
    echo "   - Commit and push changes"
    echo "   - Watch GitHub Actions workflows"
    echo ""
    echo "3. ${GREEN}Test rollback capabilities${NC}"
    echo "   - Use the rollback workflow in GitHub Actions"
    echo "   - Test configuration validation"
    echo ""
    echo "4. ${GREEN}Customize for your use case${NC}"
    echo "   - Modify environment configurations"
    echo "   - Add new CI/CD workflows"
    echo "   - Extend infrastructure definitions"
    echo ""
    echo "5. ${GREEN}Review documentation${NC}"
    echo "   - docs/presentation.md for presentation materials"
    echo "   - docs/implementation-guide.md for detailed steps"
    echo "   - README.md for project overview"
    echo ""
}

# Main execution
main() {
    echo -e "${BLUE}================================${NC}"
    echo -e "${BLUE}  Configuration as Code Demo${NC}"
    echo -e "${BLUE}        Quick Start${NC}"
    echo -e "${BLUE}================================${NC}"
    echo ""
    
    # Check prerequisites
    check_prerequisites
    
    # Show project structure
    show_project_structure
    
    # Install dependencies
    install_dependencies
    
    # Validate configurations
    validate_configurations
    
    # Start infrastructure (optional)
    read -p "Do you want to start the infrastructure with Docker? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        start_infrastructure
    fi
    
    # Start application
    start_application
    
    # Run demo scenarios
    run_demo_scenarios
    
    echo ""
    echo -e "${GREEN}================================${NC}"
    echo -e "${GREEN}  Demo Setup Complete!${NC}"
    echo -e "${GREEN}================================${NC}"
    echo ""
    
    # Show next steps
    show_next_steps
    
    print_status "The application is running in the background."
    print_status "To stop it, use: pkill -f 'node src/index.js'"
    print_status "To view logs, check the terminal output above."
}

# Run main function
main "$@" 