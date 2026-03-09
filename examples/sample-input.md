# Sample Document for Desensitization Testing

This is a sample document containing various types of sensitive information that should be desensitized.

## Contact Information

For more information, contact john.doe@company.com or call +1-555-123-4567.

You can also reach our support team at support@internal-company.com.

## Server Configuration

Our production server is hosted at 192.168.1.100 and the staging server at 10.0.0.50.

Internal documentation is available at http://internal.company.com/docs

## Authentication

API access requires authentication:

```bash
export API_KEY=sk_test_xxxxxxxxxxxxxxxxxxxx
export DATABASE_URL=postgresql://admin:secretpass123@db.company.com:5432/proddb
```

## Team Members

Project led by 张三 (zhang.san@company.com) and 李四 (Employee-ID: EMP-123456).

## Code Examples

Here's a Python script to connect to our database:

```python
import psycopg2

conn = psycopg2.connect(
    host="192.168.1.100",
    database="internal_db",
    user="admin",
    password="P@ssw0rd123"
)
```

## Internal Project Information

This document is part of ProjectAlpha (PROJ-XY-2024), managed by Acme Corporation's internal team.

The project repository is at `/Users/john.doe/workspace/secret-project/`.

## Image References

![Architecture Diagram](/Users/john.doe/Documents/internal-diagrams/architecture.png)

## Credentials

JWT Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c

AWS Key: AKIAIOSFODNN7EXAMPLE

## Notes

This is a test document. In real usage, these would be actual sensitive information from your work documents.
