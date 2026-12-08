// ============================================================================
// Auto-Generated Jenkinsfile by Self-Service CI/CD PaaS (Config v2)
// Command Templates: inline-commands.json (Direct Inline CLI Execution)
// Pipeline: python-test (python_test) | Mode: Multibranch | Branch: main
// ============================================================================

pipeline {
  agent {
    label 'python-agent-3-12'
  }

  options {
    timestamps()
    disableConcurrentBuilds()
    timeout(time: 60, unit: 'MINUTES')
  }

  environment {
    APP_ENV = "production"
    IMAGE_NAME = "myapp"
    IMAGE_TAG = "1.0"
    HARBOR_URL = "10.0.1.18:30083"
    HARBOR_CREDENTIALS = "harbor-credentials"
    PIPELINE_NAME = "python-test"
    PIPELINE_MODE = "Multibranch"
    TARGET_BRANCH = "main"
    SONARQUBE_SERVER = "sonar-server"
    SONAR_TOKEN = credentials('sonarqube-token')
    APP_LANGUAGE = "Java"
    BUILD_TOOL = "Maven"
    RUNTIME_VERSION = "21"
    DEPLOY_ENV = "Production US-East"
    DOCKER_IMAGE_TAG = "main-${BUILD_NUMBER}"
  }

  stages {
    // Branch Stage for "main"
    stage('Build') {
      steps {
        // Step: Python Dependency Installation (PythonDependencyInstall)
        container('python') {
          dir('backend/') {
            sh 'pip install -r requirements.txt'
          }
        }
      }
    }

    // Branch Stage for "main"
    stage('Custom') {
      steps {
        // Step: Execute Command (ExecuteCommand)
        sh '''
cd backend
python manage.py test
'''
      }
    }

    // Branch Stage for "main"
    stage('Security') {
      steps {
        // Step: SonarQube Scan (SonarQubeScan)
        withSonarQubeEnv('sonar-server') {
          withEnv(["PATH+SONAR=${tool 'SonarScanner'}/bin"]) {
            sh 'sonar-scanner -Dsonar.projectKey=my-service-key -Dsonar.projectName="My Service" -Dsonar.sources=src/'
          }
        }
      }
    }

    // Branch Stage for "main"
    stage('Containerization') {
      steps {
        // Step: Docker Push (DockerPush)
        container('kaniko') {
          withCredentials([usernamePassword(credentialsId: 'harbor-credentials', usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
            sh '''
              mkdir -p /kaniko/.docker
              trap 'rm -f /kaniko/.docker/config.json' EXIT
              AUTH=$(printf '%s:%s' "$DOCKER_USER" "$DOCKER_PASS" | base64 | tr -d '\n')
              printf '{"auths":{"%s":{"auth":"%s"}}}\n' "10.0.1.18:30083" "$AUTH" > /kaniko/.docker/config.json
              /kaniko/executor --dockerfile=Dockerfile --context=. --cache=true --destination=10.0.1.18:30083/myapp:1.0
            '''
          }
        }
      }
    }
  }

  post {
    always {
      echo "Completed python-test on branch main (Config v2)"
    }
  }
}