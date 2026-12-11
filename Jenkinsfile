// ============================================================================
// Auto-Generated Jenkinsfile by Self-Service CI/CD PaaS (Config v6)
// Command Templates: inline-commands.json (Direct Inline CLI Execution)
// Pipeline: python-test (python_test) | Mode: Multibranch | Branch: main
// ============================================================================

pipeline {
  agent {
    kubernetes {
      defaultContainer 'jnlp'
      yaml '''
apiVersion: v1
kind: Pod
spec:
  containers:
    - name: jnlp
      image: jenkins/inbound-agent:latest
      workingDir: /home/jenkins/agent
    - name: python
      image: python:3.12-slim
      workingDir: /home/jenkins/agent
      command:
        - /bin/sh
        - -c
        - "sleep 8640000"
      tty: true
    - name: sonar-scanner
      image: sonarsource/sonar-scanner-cli:latest
      workingDir: /home/jenkins/agent
      command:
        - /bin/sh
        - -c
        - "sleep 8640000"
      tty: true
    - name: kaniko
      image: gcr.io/kaniko-project/executor:debug
      workingDir: /home/jenkins/agent
      command:
        - /busybox/sh
        - -c
        - "mkdir -p /bin && ln -sf /busybox/* /bin/ && while true; do /busybox/sleep 3600; done"
      tty: true
'''
    }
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
          dir('backend') {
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
        container('sonar-scanner') {
          withSonarQubeEnv('sonar-server') {
            sh 'sonar-scanner -Dsonar.projectKey=my-service-key -Dsonar.projectName="My Service" -Dsonar.sources=src/main/java -Dsonar.tests=src/test/java -Dsonar.java.binaries=target/classes -Dsonar.coverage.jacoco.xmlReportPaths=target/site/jacoco/jacoco.xml'
          }
        }
      }
    }

    // Branch Stage for "main"
    stage('Containerization') {
      steps {
        // Step: Docker Push (DockerPush)
        container('kaniko') {
          withCredentials([usernamePassword(credentialsId: 'harbor-robot-sub-726208eefc', usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
            sh '''
              mkdir -p /kaniko/.docker
              trap 'rm -f /kaniko/.docker/config.json' EXIT
              AUTH=$(printf '%s:%s' "$DOCKER_USER" "$DOCKER_PASS" | base64 | tr -d '\n')
              printf '{"auths":{"%s":{"auth":"%s"}}}\n' "10.0.1.18:30083" "$AUTH" > /kaniko/.docker/config.json
              /kaniko/executor --dockerfile=Dockerfile --context=. --cache=true --destination=10.0.1.18:30083/ci-sub-726208eefc/myapp:1.0 --insecure
            '''
          }
        }
      }
    }
  }

  post {
    always {
      echo "Completed python-test on branch main (Config v6)"
    }
  }
}