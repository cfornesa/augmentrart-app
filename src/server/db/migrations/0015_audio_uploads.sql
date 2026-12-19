ALTER TABLE files
  DROP CONSTRAINT files_role_check,
  DROP CONSTRAINT files_content_type_check,
  ADD CONSTRAINT files_role_check CHECK (role IN ('image', 'model', 'audio')),
  ADD CONSTRAINT files_content_type_check CHECK (content_type IN ('image/png', 'image/jpeg', 'model/gltf-binary', 'model/gltf+json', 'audio/mpeg', 'audio/wav', 'audio/ogg'));
