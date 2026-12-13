
- (14.12.2026) Lỗi "reference to deleted Group": SketchUp tự xoá group/definition rỗng khi commit_operation. Không tạo sẵn group rỗng cho bước sau; tạo ngay lúc đổ hình và kiểm `valid?`. Mô phỏng thử phải giả lập việc xoá này.

- (14.12.2026) D5 gom cả file LiveSync thành một vật thể khóa, không thay được từng cây 2D trong D5. Đổi cây ngay trong SketchUp (file-rb/doi_cay_3d.rb) rồi sync.
