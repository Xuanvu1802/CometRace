import { Compass, Play, X } from 'lucide-react';

interface RulesModalProps {
  onClose: () => void;
  onStartTutorial?: () => void;
}

export function RulesModal({ onClose, onStartTutorial }: RulesModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090c1c]/32 backdrop-blur-md">
      <div className="w-full max-w-3xl max-h-[88vh] bg-[#fffaf0]/82 backdrop-blur-xl text-slate-900 rounded-3xl border-[3px] border-[#1d2142]/90 comic-shadow flex flex-col overflow-hidden animate-pop-in">
        <div className="px-6 py-4 bg-amber-300/80 backdrop-blur-md border-b-[3px] border-[#1d2142]/80 flex items-center justify-between gap-4">
          <h2 className="font-display font-extrabold text-2xl text-[#1d2142]">
            Hướng Dẫn Luật Chơi
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/80 hover:bg-white border-2 border-[#1d2142] cursor-pointer"
            aria-label="Đóng hướng dẫn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto slim-scroll space-y-6 text-sm leading-relaxed">
          {onStartTutorial && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#1d2142] text-white border-2 border-amber-300/80 comic-shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/50 flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="font-display font-extrabold text-base text-amber-300">
                    Trận hướng dẫn nhanh (1–2 phút)
                  </div>
                  <p className="text-xs text-indigo-100/90 mt-0.5 leading-snug">
                    Trực tiếp rút bài, dùng thẻ, kích hoạt kỹ năng, đi vào Shop lấy thùng đồ và xem Sao Chổi rơi ngay trên bản đồ.
                  </p>
                </div>
              </div>
              <button
                onClick={onStartTutorial}
                className="comic-btn shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Chơi thử ngay
              </button>
            </div>
          )}

          <section>
            <h3 className="font-display font-bold text-lg text-[#1d2142] mb-1">
              1. Mục tiêu trò chơi
            </h3>
            <p className="text-slate-700">
              Thu thập thật nhiều <strong>thùng đồ tiếp tế</strong> (tổng 32 thùng mặc định trên 19 Shop, cùng ô đặc biệt <strong>Siêu Thị Vàng</strong>) trước
              khi <strong>Sao Chổi</strong> phá hủy toàn bộ các Shop. Người có nhiều thùng đồ nhất khi
              trò chơi kết thúc sẽ giành chiến thắng. Nếu hòa điểm, vòng{' '}
              <strong>Phân Thắng Bại</strong> sẽ được kích hoạt!
            </p>
          </section>

          <section>
            <h3 className="font-display font-bold text-lg text-[#1d2142] mb-2">
              2. Trình tự một lượt chơi (7 bước)
            </h3>
            <ol className="list-decimal pl-5 space-y-1 text-slate-700">
              <li><strong>Rút bài:</strong> Rút 1 thẻ trang bị (tối đa 6 thẻ trên tay; vượt quá phải bỏ bớt).</li>
              <li><strong>Gieo xúc xắc:</strong> Xác định số bước di chuyển trong lượt.</li>
              <li><strong>Di chuyển:</strong> Chọn hướng đi hợp lệ theo các đường nối trên bản đồ, không vượt quá số bước.</li>
              <li><strong>Xử lý ô đến:</strong> Kích hoạt hiệu ứng của ô đặc biệt (nếu có).</li>
              <li><strong>Thu thập tự động / Tương tác:</strong> Khi đến Shop còn hàng, hệ thống tự động nhận ngay 1 thùng đồ! Nếu đến ô có đối thủ sẽ đẩy dây chuyền cướp thùng.</li>
              <li><strong>Dùng Thẻ bài & Kỹ năng:</strong> Nhấn vào thẻ Đỏ (trong lượt) hoặc thẻ Xanh (phòng thủ/phản ứng) để sử dụng và chọn mục tiêu (đối thủ, bản thân, Shop hoặc trạm xe buýt); nhấn thẻ kỹ năng cung hoàng đạo để kích hoạt (1 lần đến khi hồi phục).</li>
              <li><strong>Kết thúc lượt:</strong> Nhấn nút xác nhận kết thúc lượt để chuyển sang người tiếp theo.</li>
            </ol>
          </section>

          <section>
            <h3 className="font-display font-bold text-lg text-[#1d2142] mb-2">
              3. Cơ chế đẩy quân & cướp thùng đồ
            </h3>
            <p className="text-slate-700">
              Khi bạn dừng chân đúng ô có đối thủ, bạn sẽ <strong>đẩy đối thủ</strong> sang một ô kề
              bên hợp lệ theo hướng bạn chọn. Nếu ô đó đã có người khác đứng, hiệu ứng <strong>đẩy dây chuyền</strong>{' '}
              sẽ xảy ra liên tiếp. <strong>Người cuối cùng trong dây chuyền</strong> mất 1 thùng đồ
              cho người thực hiện cú đẩy (nếu họ có thùng và không dùng khiên/thẻ Xanh chặn).
            </p>
          </section>

          <section>
            <h3 className="font-display font-bold text-lg text-[#1d2142] mb-2">
              4. 5 loại ô đặc biệt trên bản đồ
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-800">
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <strong>Trạm Xe Buýt (BUS STOP):</strong> Dịch chuyển ngay tới bất kỳ trạm xe buýt nào khác.
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <strong>Thêm / Bớt Trang Bị:</strong> Rút thêm 1 thẻ (+THẺ) hoặc bỏ bớt 1 thẻ (-THẺ).
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <strong>Dừng Một Lượt:</strong> Lượt kế tiếp không được di chuyển nhưng vẫn được rút 1 thẻ.
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <strong>Nổ Shop:</strong> Gieo thêm 1 xúc xắc, số điểm là số lá Sao Chổi sẽ lật ngay!
              </div>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 sm:col-span-2">
                <strong>Siêu Thị Vàng & Mất Thùng Đồ:</strong> Đứng tại <strong>Siêu Thị Vàng</strong> được chọn 1 thùng từ bất kỳ cửa hàng nào còn hàng. Ô <strong>Mất Thùng Đồ</strong> sẽ hủy 1 thùng đồ đang có.
              </div>
            </div>
          </section>

          <section>
            <h3 className="font-display font-bold text-lg text-[#1d2142] mb-2">
              5. Thẻ trang bị (48 lá) & Sự kiện Sao Chổi (19 lá)
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li><strong>Thẻ Đỏ (26 lá):</strong> Chỉ sử dụng trong lượt của bạn để tăng tốc, hút thùng, hoán đổi vị trí, đẩy xa, soi bài Sao Chổi...</li>
              <li><strong>Thẻ Xanh (22 lá):</strong> Dùng phòng thủ trước hoặc phản ứng ngay khi bị đẩy cướp, bị Sao Chổi đánh trúng hoặc rơi vào ô Mất Thùng.</li>
              <li><strong>Sự kiện Sao Chổi:</strong> Sau khi tất cả người chơi xong 1 vòng, lá Sao Chổi sẽ tự động lật. Shop đó bị phá hủy, toàn bộ thùng còn lại bị loại bỏ, và ai đang đứng tại Shop đó mất 1 thùng (nếu không có khiên).</li>
            </ul>
          </section>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
            Lưu ý: Bản đồ hành tinh cầu vồng và bộ kỹ năng 12 cung hoàng đạo hiện là phiên bản thiết kế sáng tạo và dữ liệu mẫu có thể tùy chỉnh, không phải bản sao chính thức của sản phẩm thương mại.
          </p>
        </div>
      </div>
    </div>
  );
}
