-- Creates one isolated database per PARIKSHAHUB microservice.
-- Services must never query or join across another service's database.

CREATE DATABASE parikshahub_application;
CREATE DATABASE parikshahub_exam_ops;
CREATE DATABASE parikshahub_evaluation;
CREATE DATABASE parikshahub_notifications;
CREATE DATABASE parikshahub_support;
