# Sample Document for Desensitization Testing

This is a sample document containing various types of sensitive information that should be desensitized.

## Contact Information

For more information, contact [EMAIL_REDACTED] or call [PHONE_REDACTED].

You can also reach our support team at [EMAIL_REDACTED].

## Server Configuration

Our production server is hosted at [IP_REDACTED] and the staging server at [IP_REDACTED].

Internal documentation is available at [INTERNAL_LINK_REDACTED]

## Authentication

API access requires authentication:

```bash
[CODE_BLOCK_MASKED - may contain sensitive commands]
```

## Team Members

Project led by Employee001 ([EMAIL_REDACTED]) and Employee002 (Employee-ID: [EMPLOYEE_ID]).

## Code Examples

Here's a Python script to connect to our database:

```python
import psycopg2

conn = psycopg2.connect(
    host="[IP_REDACTED]",
    database="internal_db",
    user="admin",
    password="[PASSWORD]"
)
```

## Internal Project Information

This document is part of ProjectX ([PROJECT_CODE]), managed by CompanyX's internal team.

The project repository is at `/Users/[USER]/workspace/[SECRET]-project/`.

## Image References

![Architecture Diagram](/Users/[USER]/Documents/internal-diagrams/architecture.png)

## Credentials

JWT Token: [JWT_TOKEN_REDACTED]

AWS Key: [AWS_KEY_REDACTED]

## Notes

This is a test document. In real usage, these would be actual sensitive information from your work documents.
