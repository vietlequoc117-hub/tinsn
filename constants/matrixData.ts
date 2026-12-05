import { Topic, CellData, KnowledgeUnit } from '../types';

const emptyCell: CellData = { questions: 0, score: 0 };

const createEmptyUnit = (name: string, requirements?: KnowledgeUnit['requirements']): KnowledgeUnit => {
    return {
        name,
        requirements,
        levels: {
            // FIX: Corrected typo from emptycell to emptyCell.
            mc: { know: { ...emptyCell }, understand: { ...emptyCell }, apply: { ...emptyCell } },
            // FIX: Corrected typo from emptycell to emptyCell.
            tf: { know: { ...emptyCell }, understand: { ...emptyCell }, apply: { ...emptyCell } },
            // FIX: Corrected typo from emptycell to emptyCell.
            sa: { know: { ...emptyCell }, understand: { ...emptyCell }, apply: { ...emptyCell } },
            // FIX: Corrected typo from emptycell to emptyCell.
            essay: { know: { ...emptyCell }, understand: { ...emptyCell }, apply: { ...emptyCell } },
        },
    };
};

const grade10Data: Topic[] = [
  {
    topicName: 'Chủ đề 1: Máy tính và xã hội tri thức',
    units: [
      createEmptyUnit('Bài 1: Thông tin và xử lí thông tin', {
        know: 'Biết được thông tin, dữ liệu là gì.\nBiết đc xử lý thông tin là gì.',
        understand: 'Phân biệt được thông tin và dữ liệu.',
        apply: ''
      }),
      createEmptyUnit('Bài 2: Vai trò của thiết bị thông minh và tin học đối với xã hội', {
        know: 'Giới thiệu được các thành tựu nổi bật ở các mốc thời gian để minh họa sự phát triển của tin học.',
        understand: 'Nêu được sự ưu việt của việc lưu trữ, xử lý truyền thông tin bằng thiết bị số.',
        apply: 'Chuyển đổi được giữa các đơn vị lưu trữ dữ liệu.'
      }),
      createEmptyUnit('Bài 3: Một số kiểu dữ liệu và dữ liệu văn bản', {
        know: 'Biết được các thao tác sử dụng máy tính đúng cách.',
        understand: '',
        apply: 'Sử dụng được các chức năng cơ bản của điện thoại thông minh.'
      }),
      createEmptyUnit('Bài 4: Hệ nhị phân và dữ liệu số nguyên', {
        know: 'Nhận biết được một vài thiết bị số thông dụng khác ngoài máy tính.\nNêu được đặc trưng của Cách mạng công nghệ 4.0.',
        understand: 'Trình bày được những đóng góp cơ bản của tin học đối với xã hội, nêu được ví dụ minh họa.\nGiải thích được các thiết bị đó cũng là những hệ thống xử lý thông tin.\nGiải thích được vai trò của những thiết bị thông minh đối với sự phát triển của xã hội và cuộc cách mạng công nghiệp lần thứ 4.',
        apply: ''
      }),
      createEmptyUnit('Bài 5: Dữ liệu logic'),
      createEmptyUnit('Bài 6: Dữ liệu âm thanh và hình ảnh'),
      createEmptyUnit('Bài 7: Thực hành sử dụng thiết bị số thông dụng'),
    ],
  },
  {
    topicName: 'Chủ đề 2: Mạng máy tính và Internet',
    units: [
      createEmptyUnit('Bài 8: Mạng máy tính trong cuộc sống hiện đại', {
        know: 'Nêu được những nguy cơ tác hại mà Internet có thể gây ra.\nTrình bày được sơ lược về phần mềm độc hại.',
        understand: 'Trình bày được những thay đổi về chất lượng cuộc sống, phương thức học tập và làm việc mà mạng máy tính đem lại.\nTrình bày được cách đề phòng những tác hại đó.',
        apply: 'Sử dụng được một số công cụ để ngăn ngừa và diệt phần mềm độc hại.'
      }),
      createEmptyUnit('Bài 9: An toàn trong không gian mạng', {
        know: 'Nêu được một số dịch vụ cụ thể mà điện toán đám mây cung cấp cho người dùng.\nNêu được khái niệm Internet vạn vật.',
        understand: 'So sánh được mạng Lan và Internet.\nNêu được ví dụ cụ thể về thay đổi trong cuộc sống mà IoT đem lại.',
        apply: 'Phát biểu được ý kiến cá nhân về lợi ích của IoT.'
      }),
      createEmptyUnit('Bài 10: Thực hành khai thác tài nguyên trên Internet', {
        know: 'Khai thác được một số nguồn học mở trên Internet.',
        understand: 'Hiểu rõ hơn dịch vụ điện toán đám mây thông qua việc sử dụng một số dịch vụ đơn giản.',
        apply: 'Sử dụng được một số chức năng xử lý thông tin trên máy tính cá nhân và thiết bị số.\nThực hiện được một số cách đề phòng tác hại từ Internet.\nThực hiện được một vài cách thông dụng để tự bảo vệ dữ liệu cá nhân.\nSử dụng được một số công cụ thông dụng để ngăn ngừa và diệt phần mềm độc hại.'
      }),
    ],
  },
  {
    topicName: 'Chủ đề 3: Đạo đức, pháp luật và văn hoá trong môi trường số',
    units: [
      createEmptyUnit('Bài 11: Ứng dụng trên môi trường số. Nghĩa vụ tôn trọng bản quyền', {
        know: 'Nêu được một số vấn đề nảy sinh về pháp luật, đạo đức, văn hóa khi giao tiếp qua mạng trở nên phổ biến.',
        understand: 'Nêu được ví dụ về sự vi phạm bản quyền thông tin và sản phẩm số. Qua ví dụ giải thích được sự vi phạm đã diễn ra như thế nào và có thể dẫn tới hậu quả gì.\nGiải thích được một số nội dung cơ bản của Luật Công nghệ thông tin, Nghị định, Luật An ninh mạng.\nGiải thích được một số khía cạnh pháp lí của vấn đề bản quyền, của việc sở hữu, sử dụng và trao đổi thông tin trong môi trường số. Nêu được ví dụ minh hoạ.',
        apply: 'Nghĩa vụ tuân thủ pháp lí trong môi trường số.'
      }),
    ],
  },
  {
    topicName: 'Chủ đề 4: Ứng dụng tin học',
    units: [
        createEmptyUnit('Bài 12: Phần mềm thiết kế đồ hoạ'),
        createEmptyUnit('Bài 13: Bổ sung các đối tượng đồ hoạ'),
        createEmptyUnit('Bài 14: Làm việc với đối tượng đường và văn bản'),
        createEmptyUnit('Bài 15: Hoàn thiện hình ảnh đồ hoạ'),
    ]
  },
  {
    topicName: 'Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính',
    units: [
        createEmptyUnit('Bài 16: Ngôn ngữ lập trình bậc cao và python', {
            know: 'Giới thiệu được sơ lược về Python – một ngôn ngữ lập trình bậc cao thông dụng.',
            understand: 'Giải thích được vì sao chúng ta cần lập trình và cần có ngôn ngữ lập trình bậc cao.',
            apply: 'Bắt đầu chạy được một vài chương trình tính toán đơn giản trong môi trường Python.'
        }),
        createEmptyUnit('Bài 17: Biến và lệnh gán', {
            know: 'Nêu được vai trò của biến và phép gán.',
            understand: '',
            apply: 'Đặt tên được cho biến, sử dụng được phép gán và cách đưa ra giá trị của biến trong Python.'
        }),
        createEmptyUnit('Bài 18: Các lệnh vào ra đơn giản', {
            know: 'Biết được Python dùng màu sắc để hỗ trợ người dùng.',
            understand: 'Bước đầu nhận thấy được cách báo lỗi của Python.',
            apply: 'Làm quen được với cửa sổ Code trong Python để soạn thảo, lưu và thực hiện chương trình.\nViết và thực hiện được một vài chương trình Python đơn giản có sử dụng biểu thức số học.\nViết được câu lệnh nhập dữ liệu là một dòng chữ.'
        }),
        createEmptyUnit('Bài 19: Câu lệnh điều kiện If', {
            know: 'Nêu được ví dụ về hằng trong chương trình.',
            understand: '',
            apply: 'Viết được câu lệnh đơn giản để nhập dữ liệu kiểu số nguyên, số thực trong Python.\nViết được câu lệnh đưa ra kết quả trong Python.'
        }),
        createEmptyUnit('Bài 20: Câu lệnh lặp For', {
            know: 'Nhận biết được chú thích trong một chương trình Python.',
            understand: '',
            apply: 'Viết và thực hiện được một vài chương trình Python đơn giản với dữ liệu nhập vào từ bàn phím.\nSử dụng được một vài hàm toán học do Python cung cấp.'
        }),
        createEmptyUnit('Bài 21: Câu lệnh lặp while', {
            know: 'Biết được các phép so sánh và các phép tính logic tạo thành biểu thức logic thể hiện điều kiện rẽ nhánh trong chương trình.',
            understand: '',
            apply: 'Viết được câu lệnh rẽ nhánh trong python.'
        }),
        createEmptyUnit('Bài 22: Kiểu dữ liệu danh sách', {
            know: '',
            understand: '',
            apply: 'Viết được chương trình đơn giản có sử dụng câu lệnh rẽ nhánh.'
        }),
        createEmptyUnit('Bài 23: Một số lệnh làm việc với dữ liệu danh sách', {
            know: 'Biết được có hai loại cấu trúc lặp để mô tả thuật toán: lặp với số lần biết trước và lặp với số lần không biết trước.',
            understand: '',
            apply: 'Viết được câu lệnh dạng For và dạng while trong Python.'
        }),
        createEmptyUnit('Bài 24: Xâu kí tự', {
            know: '',
            understand: '',
            apply: 'Viết được chương trình đơn giản có sử dụng câu lệnh lặp.\nViết được chương trình đơn giản có sử dụng câu lệnh rẽ nhánh kết hợp với câu lệnh lặp.'
        }),
        createEmptyUnit('Bài 25: Một số lệnh làm việc với xâu kí tự', {
            know: '',
            understand: '',
            apply: 'Xây dựng và sử dụng được chương trình con trong Python.\nSử dụng được chương trình con xây dựng sẵn của hệ thống.'
        }),
        createEmptyUnit('Bài 26: Hàm trong Python', {
            know: 'Tìm hiểu và sử dụng được hàm time có trong thư viện.',
            understand: '',
            apply: 'Chạy và kiểm thử được chương trình.\nRèn luyện kỹ năng viết chương trình có khai báo và gọi hàm.'
        }),
        createEmptyUnit('Bài 27: Tham số của hàm', {
            know: 'Nhận biết được kiểu dữ liệu xâu.',
            understand: '',
            apply: 'Viết được câu lệnh Python trích xâu con từ xâu cho trước.\nSử dụng được một số phép xử lý xâu thường dùng trong Python.'
        }),
        createEmptyUnit('Bài 28: Phạm vi của biến', {
            know: '',
            understand: '',
            apply: 'Tìm và xóa được kí tự trong xâu.\nTách được xâu con, thay thế được xâu con.\nĐếm được số lần xuất hiện kí tự cho trước trong xâu.'
        }),
        createEmptyUnit('Bài 29: Nhận biết lỗi chương trình', {
            know: 'Nhận biết được sơ lược cấu trúc của kiểu dữ liệu mảng trong các ngôn ngữ lập trình bậc cao.',
            understand: 'Mô tả được kiểu danh sách trong Python có cấu trúc giống như kiểu mảng.',
            apply: 'Viết được câu lệnh trong Python để khởi tạo và truy cập tới các phần tử của danh sách.\nSử dụng được một số hàm xử lí danh sách thường dùng.'
        }),
        createEmptyUnit('Bài 30: Kiểm thử và gỡ lỗi chương trình', {
            know: '',
            understand: 'Làm quen và khai thác được một số hàm xử lí danh sách.',
            apply: 'Viết được chương trình đơn giản sử dụng kiểu dữ liệu danh sách.'
        }),
        createEmptyUnit('Bài 31: Thực hành viết chương trình đơn giản', {
            know: 'Biết và khắc phục được một số lỗi thường gặp khi viết chương trình.',
            understand: '',
            apply: 'Bước đầu thực hiện được một số truy vết đơn giản để tìm và gỡ lỗi cho chương trình Python.'
        }),
        createEmptyUnit('Bài 32: Ôn tập lập trình Python', {
            know: 'Mô tả được thuật toán bằng liệt kê các bước hoặc bằng sơ đồ khối.',
            understand: '',
            apply: 'Viết và thực hiện được chương trình máy tính giải bài toán đơn giản.'
        }),
    ]
  },
  {
    topicName: 'Chủ đề 6: Hướng nghiệp với Tin học',
    units: [
        createEmptyUnit('Bài 33: Nghề thiết kế đồ hoạ máy tính', {
            know: 'Sơ lược về các công việc chính.\nYêu cầu chính về kiến thức và kĩ năng.',
            understand: 'Các ngành học có liên quan ở các cấp học tiếp theo.\nNhu cầu nhân lực hiện tại và tương lai.',
            apply: ''
        }),
        createEmptyUnit('Bài 34: Nghề phát triển phần mềm', {
            know: 'Tìm kiếm và khai thác được thông tin khái quát về nghề thiết kế và lập trình web, thiết kế và lập trình trò chơi, phát triển ứng dụng trên thiết bị di động và các ngành nghề khác.',
            understand: 'Trình bày, giới thiệu về một vài nghề trong nhóm thiết kế và lập trình.',
            apply: ''
        }),
    ]
  },
];

const grade11Data: Topic[] = [
    {
        topicName: "Chủ đề 1: Máy tính và xã hội tri thức",
        units: [
            createEmptyUnit("Bài 1: Hệ điều hành", {
                know: 'Trình bày được một cách khái quát mối quan hệ giữa phần cứng, hệ điều hành và phần mềm ứng dụng. Trình bày được vai trò riêng của mỗi thành phần trong hoạt động chung của cả hệ thống.\nTrình bày được sơ lược lịch sử phát triển, vai trò và chức năng cơ bản của hai hệ điều hành thông dụng cho PC: Hệ điều hành phần mềm thương mại và hệ điều hành phần mềm nguồn mở.',
                understand: '',
                apply: ''
            }),
            createEmptyUnit("Bài 2: Thực hành sử dụng hệ điều hành", {
                know: 'Trình bày được một cách khái quát mối quan hệ giữa phần cứng, hệ điều hành và phần mềm ứng dụng.\nTrình bày được vài nét chính về một hệ điều hành thông dụng cho thiết bị di động và sử dụng được một số tiện ích cơ bản của hệ điều hành đó.',
                understand: '',
                apply: 'Sử dụng được một số tiện ích có sẵn của hệ điều hành để nâng cao hiệu suất sử dụng máy tính.\nKết nối được các bộ phận thân máy, bàn phím, chuột, màn hình của máy tính với nhau.\nKết nối được PC với các thiết bị số thông dụng như máy in, điện thoại di động, máy ảnh số....\nTùy chỉnh được một vài chức năng cơ bản của máy tính và các thiết bị vào – ra thông dụng để phù hợp với nhu cầu sử dụng và đạt hiệu quả tốt hơn.'
            }),
            createEmptyUnit("Bài 3: Phần mềm nguồn mở và phần mềm chạy trên Internet", {
                know: 'Nêu được vai trò của phần mềm mã nguồn mở và phần mềm thương mại đối với sự phát triển của ICT.\nNêu được tên một số phần mềm soạn thảo văn bản, phần mềm bảng tính và phần mềm trình chiếu nguồn mở, chẳng hạn Writer, Calc và Impress trong bộ OpenOffice.',
                understand: 'Trình bày được một số khái niệm có liên quan tới phần mềm nguồn mở: bản quyền phần mềm, giấy phép công cộng, phần mềm miễn phí. So sánh được phần mềm nguồn mở với phần mềm thương mại (nguồn đóng).',
                apply: 'Biết cách khai thác các mặt mạnh của phần mềm khai thác trực tuyến, sử dụng các phần mềm này trong học tập và công việc.'
            }),
            createEmptyUnit("Bài 4: Bên trong máy tính", {
                know: 'Nhận diện được hình dạng, mô tả được chức năng của các bộ phận chính bên trong thân máy tính như CPU, RAM và các thiết bị lưu trữ. Nêu được tên và giải thích được đơn vị đo hiệu năng của chúng như GHz, GB,...',
                understand: 'Nhận biết được sơ đồ của các mạch logic AND, OR, NOT, giải thích được vai trò của các mạch logic đó trong thực hiện các tính toán nhị phân.',
                apply: 'Tuỳ chỉnh được một vài chức năng cơ bản của máy tính và các thiết bị vào – ra thông dụng để phù hợp với nhu cầu sử dụng và đạt hiệu quả tốt hơn.'
            }),
            createEmptyUnit("Bài 5: Kết nối máy tính với các thiết bị số", {
                know: '',
                understand: 'Đọc hiểu và giải thích được một số thông số cơ bản như: kích thước màn hình, CPU, RAM, dung lượng lưu trữ, độ phân giải camera,... của các thiết bị số thông dụng.',
                apply: 'Đọc hiểu được một số điểm chính trong tài liệu hướng dẫn về thiết bị số thông dụng. Thực hiện được một số những chỉ dẫn trong tài liệu đó.\nBiết được cách kết nối các bộ phận thân máy, bàn phím, chuột, màn hình của máy tín với nhau.'
            }),
        ]
    },
    {
        topicName: "Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin",
        units: [
            createEmptyUnit("Bài 6: Lưu trữ và chia sẻ tệp tin trên internet", {
                know: 'Biết được ưu, nhược điểm cơ bản của việc lưu trữ trực tuyến.',
                understand: '',
                apply: 'Sử dụng được một số công cụ trực tuyến như: Google drive, OneDrive, Dropbox... để lưu trữ và chia sẽ tập tin.'
            }),
            createEmptyUnit("Bài 7: Thực hành tìm kiếm thông tin trên Internet", {
                know: '',
                understand: '',
                apply: 'Xác định được các lưu chọn theo tiêu chí tìm kiếm để nâng cao hiệu quả tìm kiếm thông tin.\nThực hành tìm kiếm thông tin bằng cách nhập từ khóa hoặc giọng nói với Google.'
            }),
            createEmptyUnit("Bài 8: Thực hành nâng cao sử dụng thư điện tử và mạng xã hội", {
                know: '',
                understand: '',
                apply: 'Sử dụng một số chức năng nâng cao và quyền riêng tư trên mạng xã hội.\nThực hành các chức năng nâng cao trên mạng xã hội Facebook.'
            }),
        ]
    },
    {
        topicName: "Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số",
        units: [
            createEmptyUnit("Bài 9: Giao tiếp an toàn trên internet", {
                know: 'Nêu được một số dạng lừa đảo phổ biến trên mạng và những biện pháp phòng tránh.',
                understand: '',
                apply: 'Giao tiếp được trên mạng qua email, chat, mạng xã hội,... và trong môi trường số một cách văn minh, phù hợp với các quy tắc và văn hoá ứng xử.'
            }),
        ]
    },
    {
        topicName: "Chủ đề 4: Giới thiệu các hệ cơ sở dữ liệu",
        units: [
            createEmptyUnit("Bài 10: Lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí", {
                know: 'Nhận biết được nhu cầu lưu trữ và khai thác thông tin cho bài toán quản lý.',
                understand: 'Nêu được những khái niệm cơ bản của hệ Cơ sở dữ liệu. Giải thích được các khái niệm đó qua ví dụ minh họa.',
                apply: ''
            }),
            createEmptyUnit("Bài 11: Cơ sở dữ liệu", {
                know: 'Biết được các phần mềm quản trị CSDL có cơ chế kiểm soát các cập nhật dữ liệu để đảm bảo rằng buộc khóa.',
                understand: 'Diễn đạt được khái niệm quan hệ (bảng) và khóa của một quan hệ. Giải thích được các khái niệm đó qua ví dụ minh họa.\nGiải thích được ràng buộc khóa là gì.',
                apply: ''
            }),
            createEmptyUnit("Bài 12: Hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu", {
                know: 'Biết được các phần mềm quản trị CSDL có cơ chế kiểm soát các cập nhật dữ liệu để đảm bảo ràng buộc khóa ngoài.',
                understand: 'Diễn đạt được khái niệm khóa ngoài của một bảng và mối liên kết giữa các bảng. Giải thích được các khái niệm đó qua ví dụ minh họa.\nGiải thích ràng buộc khóa ngoài là gì.',
                apply: ''
            }),
            createEmptyUnit("Bài 13: Cơ sở dữ liệu quan hệ", {
                know: '',
                understand: 'Diễn đạt được khái niệm biểu mẫu trong các CSDL và ứng dụng CSDL.\nGiải thích được những ưu điểm khi người dùng xem và cập nhật dữ liệu cho CSDL thông qua biểu mẫu.',
                apply: ''
            }),
            createEmptyUnit("Bài 14: SQL - Ngôn ngữ truy vấn có cấu trúc", {
                know: '',
                understand: 'Diễn đạt được khái niệm truy vẫn CSDL.\nGiải thích được cấu trúc cơ bản SELECT...FROM...WHERE... của câu lệnh SQL.',
                apply: 'Nêu được một vài ví dụ minh họa việc dùng truy vẫn để tổng hợp, tìm kiếm dữ liệu trên một bảng.'
            }),
            createEmptyUnit("Bài 15: Bảo mật và an toàn hệ cơ sở dữ liệu", {
                know: 'Nêu được tầm quan trọng của an toàn và bảo mật hệ CSDL.\nNên được một số biện pháp bảo vệ sự an toàn và bảo mật hệ CSDL.',
                understand: '',
                apply: ''
            }),
        ]
    },
    {
        topicName: "Chủ đề 5: Hướng nghiệp với tin học",
        units: [
            createEmptyUnit("Bài 16: Công việc quản trị cơ sở dữ liệu", {
                know: 'Biết được một số thông tin cơ bản về nghề quản trị CSDL: các công việc chính; yêu cầi về kiến thức, kĩ nàng; các ngành học có liên quan ở các bậc học tiếp theo; nhu cầi nhân lực hiện tại và tương lai.',
                understand: '',
                apply: 'Tự tim kiếm và khai thác được thông tin hướng nghiệp (qua các chương trình đào tạo, thông báo tuyền dụng nhân lực,...) về một vài ngành nghê liên quan khác trong lĩnh vực tin học.\nGiao lưu được với bạn bè qua các kênh truyền thông số để tham khảo và trao đồi ý kiến về những thông tin trên.'
            }),
        ]
    },
    {
        topicName: "Tin học 11 Định hướng Khoa học máy tính - Chủ đề 6: Kĩ thuật lập trình",
        units: [
            createEmptyUnit("Bài 17: Dữ liệu mảng một chiều và hai chiều"),
            createEmptyUnit("Bài 18: Thực hành dữ liệu mảng một chiều và hai chiều"),
            createEmptyUnit("Bài 19: Bài toán tìm kiếm"),
            createEmptyUnit("Bài 20: Thực hành bài toán tìm kiếm"),
            createEmptyUnit("Bài 21: Các thuật toán sắp xếp đơn giản"),
            createEmptyUnit("Bài 22: Thực hành bài toán sắp xếp"),
            createEmptyUnit("Bài 23: Kiểm thử và đánh giá chương trình"),
            createEmptyUnit("Bài 24: Đánh giá độ phức tạp thời gian thuật toán"),
            createEmptyUnit("Bài 25: Thực hành xác định độ phức tạp thời gian thuật toán"),
            createEmptyUnit("Bài 26: Phương pháp làm mịn dần trong thiết kế chương trình"),
            createEmptyUnit("Bài 27: Thực hành thiết kế chương trình theo phương pháp làm mịn dần"),
            createEmptyUnit("Bài 28: Thiết kế chương trình theo mô đun"),
            createEmptyUnit("Bài 29: Thực hành thiết kế chương trình theo mô đun"),
            createEmptyUnit("Bài 30: Thiết lập thư viện cho chương trình"),
            createEmptyUnit("Bài 31: Thực hành thiết lập thư viện chương trình"),
        ]
    },
    {
        topicName: "Tin học 11 Định hướng Tin học ứng dụng (ICT) - Chủ đề 6: Thực hành tạo và khai thác cơ sở dữ liệu",
        units: [
            createEmptyUnit("Bài 17: Quản trị cơ sở dữ liệu trên máy tính", {
                know: 'Nhận biết được một số hệ quản trị CSDL quan hệ thông dụng (MySQL, MariaDB, PostgreSQL...) và phần mềm khách quản trị CSDL (HeidiSQL).',
                understand: 'Giải thích được vai trò của phần mềm khách (client) trong việc kết nối, thao tác và quản trị CSDL trên máy tính.',
                apply: 'Cài đặt, thiết lập kết nối và làm quen được với giao diện làm việc của hệ quản trị CSDL (MySQL và HeidiSQL).'
            }),
            createEmptyUnit("Bài 18: Thực hành xác định cấu trúc bảng và các trường khóa", {
                know: 'Nêu được các thành phần cơ bản của cấu trúc bảng (tên trường, kiểu dữ liệu, kích thước, giá trị mặc định) và khái niệm khóa chính, khóa cấm trùng lặp (UNIQUE).',
                understand: 'Phân tích được bài toán quản lí thực tế để xác định các bảng cần thiết, các trường dữ liệu và trường khóa phù hợp.',
                apply: 'Thiết kế được cấu trúc các bảng và chỉ định đúng khóa chính, khóa ngoài cho một bài toán quản lí đơn giản.'
            }),
            createEmptyUnit("Bài 19: Thực hành tạo lập cơ sở dữ liệu và các bảng", {
                know: 'Biết được quy trình và các thao tác cơ bản để tạo mới một CSDL và tạo bảng dữ liệu trong HeidiSQL/MySQL.',
                understand: 'Hiểu được ý nghĩa của việc lựa chọn kiểu dữ liệu (INT, VARCHAR, DATE...) và thuộc tính (AUTO_INCREMENT, NOT NULL, PRIMARY KEY) khi tạo bảng.',
                apply: 'Tạo lập được CSDL mới và các bảng dữ liệu cùng khóa chính theo cấu trúc đã thiết kế trên hệ quản trị CSDL.'
            }),
            createEmptyUnit("Bài 20: Thực hành tạo lập các bảng có khóa ngoài", {
                know: 'Nêu được khái niệm khóa ngoài (FOREIGN KEY) và vai trò của khóa ngoài trong việc liên kết dữ liệu giữa các bảng.',
                understand: 'Giải thích được các ràng buộc tham chiếu khi tạo khóa ngoài giữa bảng con và bảng cha.',
                apply: 'Tạo lập được bảng có khóa ngoài và khai báo đúng mối liên kết tham chiếu giữa các bảng trong CSDL.'
            }),
            createEmptyUnit("Bài 21: Thực hành cập nhật và truy xuất dữ liệu các bảng", {
                know: 'Biết được các thao tác cập nhật dữ liệu (thêm mới, chỉnh sửa, xóa bản ghi) và truy xuất dữ liệu trên một bảng đơn.',
                understand: 'Hiểu được cú pháp và ý nghĩa của các mệnh đề truy vấn lọc, sắp xếp dữ liệu (SELECT, WHERE, ORDER BY) trên một bảng.',
                apply: 'Thực hiện được việc nhập, sửa, xóa dữ liệu và truy xuất, tìm kiếm, sắp xếp dữ liệu trên từng bảng bằng công cụ trực quan hoặc câu lệnh SQL.'
            }),
            createEmptyUnit("Bài 22: Thực hành cập nhật bảng dữ liệu có tham chiếu", {
                know: 'Nhận biết được các quy tắc kiểm soát toàn vẹn tham chiếu khi thêm, sửa, xóa bản ghi ở bảng có khóa ngoài.',
                understand: 'Giải thích được nguyên nhân hệ quản trị CSDL ngăn chặn hoặc báo lỗi khi cập nhật dữ liệu vi phạm ràng buộc khóa ngoài.',
                apply: 'Thực hiện cập nhật dữ liệu (thêm, sửa, xóa) chính xác trên các bảng có liên kết khóa ngoài mà vẫn đảm bảo toàn vẹn dữ liệu.'
            }),
            createEmptyUnit("Bài 23: Thực hành truy xuất dữ liệu qua liên kết các bảng", {
                know: 'Biết được mục đích của việc kết nối nhiều bảng (JOIN) khi truy xuất thông tin tổng hợp trong CSDL quan hệ.',
                understand: 'Hiểu được cách sử dụng phép nối INNER JOIN và điều kiện nối qua khóa chính – khóa ngoài trong câu lệnh SELECT.',
                apply: 'Viết và thực thi được truy vấn kết xuất thông tin từ hai hay nhiều bảng có liên kết để giải quyết yêu cầu quản lí thực tế.'
            }),
            createEmptyUnit("Bài 24: Thực hành sao lưu dữ liệu", {
                know: 'Nêu được mục đích, tầm quan trọng của việc sao lưu (backup) và phục hồi (restore) cơ sở dữ liệu.',
                understand: 'Phân biệt được các tùy chọn sao lưu cấu trúc bảng, dữ liệu bảng và tệp kịch bản SQL (.sql).',
                apply: 'Thực hiện được thao tác sao lưu CSDL ra tệp và phục hồi lại CSDL từ tệp sao lưu bằng công cụ quản trị CSDL.'
            }),
        ]
    },
    {
        topicName: "Tin học 11 Định hướng Tin học ứng dụng (ICT) - Chủ đề 7: Phần mềm chỉnh sửa ảnh và làm video",
        units: [
            createEmptyUnit("Bài 25: Phần mềm chỉnh sửa ảnh", {
                know: 'Nhận biết được chức năng cơ bản của phần mềm chỉnh sửa ảnh (như GIMP), giao diện làm việc và khái niệm lớp ảnh (Layer), độ phân giải.',
                understand: 'Giải thích được ý nghĩa của độ phân giải ảnh (DPI/PPI), kích thước ảnh và các thao tác cắt (Crop), xoay (Rotate), biến đổi ảnh.',
                apply: 'Thực hiện được các thao tác mở, cắt, xoay, thay đổi kích thước và xuất tệp ảnh phục vụ mục đích sử dụng.'
            }),
            createEmptyUnit("Bài 26: Công cụ tinh chỉnh màu sắc và công cụ chọn", {
                know: 'Nêu được tác dụng của các công cụ chỉnh màu sắc (Brightness-Contrast, Color Balance, Hue-Saturation) và các công cụ tạo vùng chọn cơ bản.',
                understand: 'Phân biệt được cách sử dụng các công cụ chọn (hình chữ nhật, hình elip, chọn tự do, chọn theo màu/Fuzzy Select) cho từng loại đối tượng ảnh.',
                apply: 'Sử dụng được công cụ chọn và tinh chỉnh độ sáng, độ tương phản, cân bằng màu sắc để cải thiện chất lượng ảnh.'
            }),
            createEmptyUnit("Bài 27: Công cụ vẽ và một số ứng dụng", {
                know: 'Nhận biết được các công cụ vẽ, tô màu (Paintbrush, Bucket Fill, Gradient), tẩy xóa và công cụ tẩy điểm ảnh/nhân bản (Clone, Healing).',
                understand: 'Hiểu được vai trò của hệ thống lớp (Layers) khi vẽ, ghép ảnh và tẩy xóa chi tiết thừa trên ảnh.',
                apply: 'Vận dụng được công cụ vẽ, tẩy xóa và lớp ảnh để phục chế, tẩy khuyết điểm hoặc thiết kế sản phẩm ảnh hoàn chỉnh.'
            }),
            createEmptyUnit("Bài 28: Tạo ảnh động", {
                know: 'Nêu được nguyên lí tạo ảnh động (GIF) từ chuỗi các khung hình (frames/layers) hiển thị liên tiếp theo thời gian.',
                understand: 'Giải thích được vai trò của thứ tự lớp ảnh, thời gian trễ giữa các khung hình và chế độ lặp khi tạo ảnh động.',
                apply: 'Thiết kế và xuất được tệp ảnh động (GIF) hoàn chỉnh từ nhiều khung hình/lớp ảnh trong phần mềm chỉnh sửa ảnh.'
            }),
            createEmptyUnit("Bài 29: Khám phá phần mềm làm phim", {
                know: 'Nhận biết được giao diện và các thành phần chính của phần mềm làm phim (như VideoPad/OpenShot): vùng tư liệu, cửa sổ xem trước, thanh thời gian (Timeline), các rãnh (Track).',
                understand: 'Hiểu được quy trình cơ bản để tạo một dự án phim từ hình ảnh, đoạn video và tệp âm thanh.',
                apply: 'Tạo được dự án mới, nhập tư liệu ảnh/video/âm thanh và sắp xếp lên các rãnh trên thanh thời gian.'
            }),
            createEmptyUnit("Bài 30: Biên tập phim", {
                know: 'Nêu được các thao tác biên tập phim cơ bản: cắt ghép cảnh, chèn hiệu ứng chuyển cảnh (Transitions), thêm phụ đề/tiêu đề (Text) và lồng âm thanh.',
                understand: 'Giải thích được cách căn chỉnh thời lượng hiển thị của hình ảnh, âm thanh và hiệu ứng để video mạch lạc, hấp dẫn.',
                apply: 'Biên tập và xuất được đoạn phim hoàn chỉnh có chuyển cảnh, văn bản giới thiệu và âm thanh đồng bộ.'
            }),
            createEmptyUnit("Bài 31: Thực hành tạo phim hoạt hình", {
                know: 'Biết được các bước xây dựng kịch bản ngắn và chuẩn bị tư liệu hình ảnh, âm thanh cho một đoạn phim hoạt hình đơn giản.',
                understand: 'Hiểu được cách kết hợp giữa công cụ chỉnh sửa ảnh và phần mềm làm phim để tạo chuyển động, lời thoại và âm thanh nền.',
                apply: 'Hoàn thiện và xuất bản được một đoạn phim hoạt hình ngắn có nội dung rõ ràng, thẩm mĩ bằng phần mềm làm phim.'
            }),
        ]
    }
];

const grade12Data: Topic[] = [
    {
        topicName: "Chủ đề 1: Máy tính và xã hội tri thức",
        units: [
            createEmptyUnit("Bài 1: Làm quen với Trí tuệ nhân tạo", {
                know: 'Biết được một số lĩnh vực nghiên cứu của AI.',
                understand: 'Giải thích được sơ lược về KN trí tuệ nhân tạo.\nNêu được ví dụ để thấy một hệ thống AI có tri thức, có khả năng suy luận và khả năng học.',
                apply: ''
            }),
            createEmptyUnit("Bài 2: Trí tuệ nhân tạo trong khoa học và đời sống", {
                know: '',
                understand: '',
                apply: 'Kết nối được máy tính với ti vi thông minh qua kết nối không dây.\nThực hiện truyền các tệp âm thanh, hình ảnh và video giữa máy tính và ti vi thông minh phù hợp với nhu cầu sử dụng và đạt hiệu quả tốt.'
            }),
        ]
    },
    {
        topicName: "Chủ đề 2: Mạng máy tính và internet",
        units: [
            createEmptyUnit("Bài 3: Một số thiết bị mạng thông dụng", {
                know: 'Nêu được chức năng chính của một số thiết bị mạng thông dụng: Access point, Switch.',
                understand: '',
                apply: ''
            }),
            createEmptyUnit("Bài 4: Giao thức mạng", {
                know: 'Mô tả sơ lược được vai trò và chức năng của giao thức mạng nói chung và giao thức TCP/IP nói riêng.',
                understand: '',
                apply: ''
            }),
            createEmptyUnit("Bài 5: Thực hành chia sẻ tài nguyên trên mạng", {
                know: '',
                understand: '',
                apply: 'Kết nối được máy tính với các thiết bị: Access Point, Switch.\nKết nối được các thiết bị di động vào mạng máy tính.\nSử dụng được các chức năng mạng của hệ điều hành để chia sẻ tài nguyên.'
            }),
        ]
    },
    {
        topicName: "Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số",
        units: [
            createEmptyUnit("Bài 6: Giao tiếp và ứng xử trong không gian mạng", {
                know: '',
                understand: 'Phân tích được ưu và nhược điểm về giao tiếp trong thế giới ảo qua các ví dụ cụ thể.\nPhân tích được tính nhân văn trong ứng xử ở một số tình huống tham gia thế giới ảo.',
                apply: ''
            }),
        ]
    },
    {
        topicName: "Chủ đề 4: Giải quyết vấn đề với sự trợ giúp của máy tính",
        units: [
             createEmptyUnit("Bài 7: HTML và cấu trúc trang web", {
                know: 'Chỉ ra được một số chức năng cơ bản của phần mềm tạo website.\nNhận biết được các thành phần của giao diện phần mềm tạo website Mobirise.',
                understand: '',
                apply: ''
            }),
            createEmptyUnit("Bài 8: Định dạng văn bản", {
                know: 'Nhận diện được cấu trúc cơ bản của một website.',
                understand: '',
                apply: 'Bước đầu sử dụng được một số chức năng chính của phần mềm tạo website.'
            }),
            createEmptyUnit("Bài 9: Tạo danh sách, bảng", {
                know: 'Nêu được ý nghĩa và cách sử dụng thanh điều hướng trong website.',
                understand: '',
                apply: 'Tạo được thanh điều hướng cho trang web.'
            }),
            createEmptyUnit("Bài 10: Tạo liên kết", {
                know: '',
                understand: '',
                apply: 'Tạo được nội dung văn bản cho trang web: nội dung viết bài, chân trang.'
            }),
            createEmptyUnit("Bài 11: Chèn tệp tin đa phương tiện và khung nội tuyến vào trang web", {
                know: '',
                understand: '',
                apply: 'Tạo được các nội dung dạng hình ảnh trên trang web: ảnh đại diện, video, thư viện ảnh dưới dạng thanh trượt và bộ sưu tập.'
            }),
            createEmptyUnit("Bài 12: Tạo biểu mẫu", {
                know: '',
                understand: '',
                apply: 'Tạo được biểu mẫu cho trang web.\nXuất bản được website dưới dạng các tệp tin HTML, tải website lên trên Internet.'
            }),
            createEmptyUnit("Bài 13: Khái niệm, vai trò của CSS"),
            createEmptyUnit("Bài 14: Định dạng văn bản bằng CSS"),
            createEmptyUnit("Bài 15: Tạo màu cho chữ và nền"),
            createEmptyUnit("Bài 16: Định dạng khung"),
            createEmptyUnit("Bài 17: Các mức ưu tiên của bộ chọn"),
            createEmptyUnit("Bài 18: Thực hành tổng hợp thiết kế trang web")
        ]
    },
    {
        topicName: "Chủ đề 5: Hướng nghiệp với tin học",
        units: [
            createEmptyUnit("Bài 19: Dịch vụ sửa chữa và bảo trì máy tính", {
                know: '',
                understand: 'Trình bày được thông tin hướng nghiệp nhóm nghề dịch vụ và quản trị: sửa chữa và bảo trì máy tính, quản trị mạng, quản trị và bảo trì hệ thống, bảo mật hệ thống thông tin.',
                apply: 'Tự tìm kiếm và khai thác được thông tin hướng nghiệp về một số nghề trong nhóm nghề dịch vụ và quản trị ngành Công nghệ thông tin.'
            }),
            createEmptyUnit("Bài 20: Nhóm nghề quản trị thuộc ngành Công nghệ thông tin", {
                know: 'Nêu được tên một số nghề trong ngành Công nghệ phần mềm hoặc trong chuyển đổi số.\nNêu được tên một số nghề ứng dụng công nghệ thông tin trong ngành Truyền thông đa phương tiện hoặc các lĩnh vực khác.',
                understand: 'Giải thích được vai trò và công việc của những nghề này.',
                apply: ''
            }),
            createEmptyUnit("Bài 21: Hội thảo hướng nghiệp", {
                know: '',
                understand: '',
                apply: 'Tìm hiểu và trình bày được thông tin tuyển sinh và hướng nghiệp một số ngành đào tạo thuộc lĩnh vực đào tạo Máy tính và Công nghệ thông tin.\nTìm hiểu và trình bày được vai trò và công việc của chuyên viên công nghệ thông tin trong một số ngành nghề có nhiều ứng dụng CNTT.\nGiao lưu được với bạn bè qua các kênh truyền thông số để tham khảo và trao đổi ý kiến về những thông tin trên.'
            }),
        ]
    },
    {
        topicName: "Tin học 12 Định hướng Khoa học máy tính - Chủ đề 6: Mạng máy tính và internet",
        units: [
            createEmptyUnit("Bài 22: Tìm hiểu thiết bị mạng"),
            createEmptyUnit("Bài 23: Đường truyền mạng và ứng dụng"),
            createEmptyUnit("Bài 24: Sơ bộ về thiết kế mạng")
        ]
    },
    {
        topicName: "Chủ đề 7: Giải quyết vấn đề với sự trợ giúp của máy tính",
        units: [
            createEmptyUnit("Bài 25: Làm quen với Học máy"),
            createEmptyUnit("Bài 26: Làm quen với Khoa học dữ liệu"),
            createEmptyUnit("Bài 27: Máy tính và Khoa học dữ liệu"),
            createEmptyUnit("Bài 28: Thực hành trải nghiệm trích rút thông tin và tri thức"),
            createEmptyUnit("Bài 29: Mô phỏng trong giải quyết vấn đề"),
            createEmptyUnit("Bài 30: Ứng dụng mô phỏng trong giáo dục")
        ]
    }
];


export const allGradesData: { [key: string]: Topic[] } = {
    '10': grade10Data,
    '11': grade11Data,
    '12': grade12Data,
};

const grade10ChemistryData: Topic[] = [
  {
    topicName: "Chủ đề 1: Cấu tạo nguyên tử & Bảng tuần hoàn",
    units: [
      createEmptyUnit("Cấu tạo nguyên tử", {
        know: "Nêu được thành phần nguyên tử (proton, neutron, electron), điện tích hạt nhân, số khối.",
        understand: "Viết được cấu hình electron nguyên tử theo ô orbital.",
        apply: "Xác định vị trí nguyên tố trong bảng tuần hoàn từ cấu hình electron."
      }),
      createEmptyUnit("Bảng tuần hoàn các nguyên tố hóa học", {
        know: "Nêu được nguyên tắc sắp xếp các nguyên tố trong bảng tuần hoàn (chu kì, nhóm).",
        understand: "Giải thích quy luật biến đổi tuần hoàn bán kính nguyên tử, độ âm điện, tính kim loại - phi kim.",
        apply: "So sánh tính chất hóa học giữa các nguyên tố trong cùng chu kì hoặc nhóm."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Liên kết hóa học",
    units: [
      createEmptyUnit("Liên kết ion & Liên kết cộng hóa trị", {
        know: "Nêu được khái niệm liên kết ion, liên kết cộng hóa trị có cực và không cực.",
        understand: "Giải thích sự hình thành liên kết dựa theo quy tắc octet.",
        apply: "Viết công thức electron, công thức Lewis và vẽ cấu trúc phân tử SVG rõ ràng."
      }),
      createEmptyUnit("Liên kết Hydrogen & Tương tác Van der Waals", {
        know: "Nêu được khái niệm liên kết hydrogen và tương tác Van der Waals.",
        understand: "Giải thích sự ảnh hưởng của liên kết hydrogen tới nhiệt độ sôi, nhiệt độ nóng chảy và độ tan của các chất.",
        apply: "So sánh nhiệt độ sôi của các chất có và không có liên kết hydrogen."
      }),
    ]
  }
];

const grade11ChemistryData: Topic[] = [
  {
    topicName: "Chủ đề 3: Đại cương Hóa học hữu cơ",
    units: [
      createEmptyUnit("Hợp chất hữu cơ và hóa học hữu cơ", {
        know: "Nêu được khái niệm hợp chất hữu cơ và hóa học hữu cơ, đặc điểm chung của các hợp chất hữu cơ.",
        understand: "Phân loại được hợp chất hữu cơ (hydrocarbon và dẫn xuất của hydrocarbon).",
        apply: "Phân tích được thành phần nguyên tố trong hợp chất hữu cơ."
      }),
      createEmptyUnit("Phương pháp tách biệt và tinh chế hợp chất hữu cơ", {
        know: "Nêu được nguyên tắc của các phương pháp: chưng cất, chiết, kết tinh, sắc ký cột.",
        understand: "Trình bày được cách tiến hành và ứng dụng của từng phương pháp trong thực tiễn.",
        apply: "Lựa chọn được phương pháp phù hợp để tách biệt và tinh chế một hỗn hợp chất hữu cơ đơn giản."
      }),
      createEmptyUnit("Công thức phân tử hợp chất hữu cơ", {
        know: "Nêu được khái niệm công thức thực nghiệm, công thức phân tử.",
        understand: "Sử dụng được tín hiệu phổ khối lượng (MS) để xác định phân tử khối của hợp chất hữu cơ.",
        apply: "Thiết lập được công thức đơn giản nhất và công thức phân tử từ dữ liệu phân tích nguyên tố."
      }),
      createEmptyUnit("Cấu trúc phân tử hợp chất hữu cơ & Đồng phân", {
        know: "Nêu được nội dung thuyết cấu tạo hóa học, khái niệm đồng phân cấu tạo và đồng phân hình học (cis/trans).",
        understand: "Hiểu được cách biểu diễn công thức cấu tạo thu gọn rõ ràng, liên kết đơn, đôi, ba.",
        apply: "Viết được công thức cấu tạo thu gọn của các đồng phân và vẽ cấu trúc phân tử (mã SVG)."
      }),
    ]
  },
  {
    topicName: "Chủ đề 4: Hydrocarbon",
    units: [
      createEmptyUnit("Alkane", {
        know: "Nêu được khái niệm alkane, công thức chung, dãy đồng đẳng, danh pháp IUPAC.",
        understand: "Trình bày được tính chất vật lý và hóa học đặc trưng (phản ứng thế halogen, cracking, phản ứng cháy).",
        apply: "Viết được phương trình hóa học và công thức cấu tạo thu gọn của sản phẩm thế theo quy tắc Markovnikov/thế vào C bậc cao."
      }),
      createEmptyUnit("Hydrocarbon không no (Alkene và Alkyne)", {
        know: "Nêu được khái niệm alkene, alkyne, công thức phân tử, danh pháp, đồng phân hình học cis/trans.",
        understand: "Giải thích được cơ chế và tính chất hóa học: phản ứng cộng H2, X2, HX, H2O, phản ứng trùng hợp, phản ứng thế ion kim loại của alkyne-1.",
        apply: "Dự đoán sản phẩm chính/phụ theo quy tắc Zaitsev, Markovnikov; viết công thức cấu tạo thu gọn rõ ràng và vẽ cấu trúc liên kết."
      }),
      createEmptyUnit("Hydrocarbon thơm (Arene)", {
        know: "Nêu được khái niệm arene, công thức chung của dãy benzene, đặc điểm cấu trúc vòng benzen thơm.",
        understand: "Trình bày được tính chất hóa học của benzene, toluene: phản ứng thế ở nhân thơm (halogen hóa, nitro hóa) và phản ứng oxi hóa nhánh.",
        apply: "Vận dụng quy tắc thế vào vòng benzen để viết công thức cấu tạo thu gọn, xuất mã SVG cấu trúc vòng benzen khi cần minh họa."
      }),
    ]
  },
  {
    topicName: "Chủ đề 5: Dẫn xuất Halogen - Alcohol - Phenol",
    units: [
      createEmptyUnit("Dẫn xuất Halogen", {
        know: "Nêu được khái niệm, danh pháp, đồng phân của dẫn xuất halogen.",
        understand: "Trình bày được phản ứng thế nhóm halogen bằng nhóm -OH, phản ứng tách hydro halogenua.",
        apply: "Viết công thức cấu tạo thu gọn của các đồng phân dẫn xuất halogen."
      }),
      createEmptyUnit("Alcohol", {
        know: "Nêu được khái niệm alcohol, công thức chung, bậc alcohol, danh pháp, liên kết hydrogen liên phân tử.",
        understand: "Giải thích tính chất hóa học của alcohol: phản ứng thế H của nhóm -OH với Na, phản ứng thế nhóm -OH, tách nước tạo alkene/ether, oxi hóa không hoàn toàn bằng CuO.",
        apply: "Viết công thức cấu tạo thu gọn rõ ràng của alcohol (ví dụ: CH3-CH2-OH, CH3-CH(OH)-CH3) và phân biệt alcohol đa chức có nhóm OH liền kề."
      }),
      createEmptyUnit("Phenol", {
        know: "Nêu được khái niệm phenol, cấu trúc phân tử có nhóm -OH liên kết trực tiếp với vòng benzen.",
        understand: "Giải thích ảnh hưởng qua lại giữa nhóm -OH và vòng benzen: tính acid yếu của phenol (tác dụng NaOH, không đổi màu quỳ), phản ứng thế vào nhân thơm tạo 2,4,6-tribromophenol kết tủa trắng.",
        apply: "Viết công thức cấu tạo thu gọn, vẽ cấu trúc phân tử phenol và dẫn xuất bằng mã SVG rõ nét."
      }),
    ]
  },
  {
    topicName: "Chủ đề 6: Hợp chất Carbonyl & Carboxylic Acid",
    units: [
      createEmptyUnit("Hợp chất Carbonyl (Aldehyde - Ketone)", {
        know: "Nêu được khái niệm, công thức tổng quát, danh pháp của aldehyde và ketone.",
        understand: "Trình bày tính chất hóa học đặc trưng: phản ứng khử bằng NaBH4/LiAlH4, phản ứng oxi hóa nhóm -CHO (tráng bạc với AgNO3/NH3, Cu(OH)2/NaOH), phản ứng tạo iodoform.",
        apply: "Viết công thức cấu tạo thu gọn rõ ràng có chứa nhóm chức -CHO, >C=O, phân biệt aldehyde và ketone."
      }),
      createEmptyUnit("Carboxylic Acid", {
        know: "Nêu được khái niệm, danh pháp, cấu tạo nhóm carboxyl (-COOH), liên kết hydrogen giữa các phân tử acid.",
        understand: "Trình bày tính acid (phản ứng với quỳ tím, kim loại, basic oxide, base, muối) và phản ứng ester hóa với alcohol.",
        apply: "Viết công thức cấu tạo thu gọn mạch thẳng và phân nhánh, danh pháp IUPAC và tên thông thường của carboxylic acid."
      }),
    ]
  }
];

const grade12ChemistryData: Topic[] = [
  {
    topicName: "Chủ đề 1: Ester - Lipid",
    units: [
      createEmptyUnit("Ester", {
        know: "Nêu được khái niệm ester, công thức tổng quát của ester no đơn chức hở (CnH2nO2), danh pháp.",
        understand: "Trình bày được tính chất hóa học: phản ứng thủy phân trong môi trường acid (thuận nghịch) và môi trường kiềm (xà phòng hóa - một chiều).",
        apply: "Viết công thức cấu tạo thu gọn rõ ràng của các đồng phân ester (R-COO-R'), giải bài toán thủy phân ester."
      }),
      createEmptyUnit("Lipid và Chất béo", {
        know: "Nêu được khái niệm lipid, chất béo (triglyceride), acid béo no (palmitic, stearic) và không no (oleic, linoleic).",
        understand: "Trình bày phản ứng thủy phân chất béo trong môi trường kiềm (xà phòng hóa), phản ứng hydrogen hóa chất béo lỏng thành chất béo rắn.",
        apply: "Viết công thức cấu tạo thu gọn của triglyceride, tính chỉ số xà phòng hóa và khối lượng xà phòng tạo thành."
      }),
      createEmptyUnit("Xà phòng và Chất giặt rửa", {
        know: "Nêu được thành phần của xà phòng và chất giặt rửa tổng hợp.",
        understand: "Giải thích cơ chế tẩy rửa của xà phòng dựa trên cấu trúc lưỡng ái (đầu ưa nước, đuôi kị nước).",
        apply: "So sánh ưu nhược điểm của xà phòng và chất giặt rửa tổng hợp trong môi trường nước cứng."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Carbohydrate",
    units: [
      createEmptyUnit("Glucose và Fructose", {
        know: "Nêu được công thức phân tử C6H12O6, trạng thái tự nhiên, tính chất vật lý của glucose và fructose.",
        understand: "Trình bày cấu trúc phân tử dạng mạch hở và mạch vòng (alpha, beta), tính chất hóa học của polyalcohol và aldehyde.",
        apply: "Viết công thức cấu tạo thu gọn, xuất mã SVG biểu diễn cấu trúc vòng pyranose/furanose của glucose/fructose."
      }),
      createEmptyUnit("Saccharose và Maltose", {
        know: "Nêu được công thức phân tử C12H22O11, đặc điểm cấu tạo do các gốc monosaccharide liên kết qua cầu oxygen.",
        understand: "Giải thích tính chất hóa học: phản ứng thủy phân, phản ứng với Cu(OH)2 tạo dung dịch màu xanh lam.",
        apply: "Phân biệt saccharose (không có tính khử) và maltose (có tính khử) bằng phản ứng hóa học."
      }),
      createEmptyUnit("Tinh bột và Cellulose", {
        know: "Nêu được công thức phân tử (C6H10O5)n, trạng thái tự nhiên, cấu trúc polymer mạch không phân nhánh (amylose, cellulose) và phân nhánh (amylopectin).",
        understand: "Trình bày phản ứng thủy phân và phản ứng tạo màu xanh tím của tinh bột với iodine, phản ứng của cellulose với HNO3 tạo cellulose trinitrate.",
        apply: "Tính toán lượng glucose hoặc ethanol điều chế từ tinh bột và cellulose qua các phản ứng thủy phân/lên men."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Hợp chất chứa Nitrogen",
    units: [
      createEmptyUnit("Amine", {
        know: "Nêu được khái niệm amine, phân loại theo bậc amine (bậc 1, 2, 3), danh pháp IUPAC và gốc chức.",
        understand: "Giải thích tính base của amine so với ammonia, phản ứng với acid tạo muối, phản ứng thế ở nhân thơm của aniline với dung dịch bromine tạo kết tủa trắng.",
        apply: "Viết công thức cấu tạo thu gọn rõ ràng của các đồng phân amine (ví dụ: CH3-NH-CH3, CH3-CH2-NH2), vẽ cấu trúc aniline bằng SVG."
      }),
      createEmptyUnit("Amino Acid", {
        know: "Nêu được khái niệm amino acid, công thức tổng quát của alpha-amino acid, các amino acid tiêu biểu (Gly, Ala, Val, Lys, Glu).",
        understand: "Giải thích tính chất lưỡng tính (tác dụng với acid mạnh và base mạnh), phản ứng ester hóa, trạng thái ion lưỡng cực.",
        apply: "Viết công thức cấu tạo thu gọn rõ ràng của amino acid (ví dụ: H2N-CH2-COOH), xác định pH môi trường dung dịch amino acid."
      }),
      createEmptyUnit("Peptide và Protein", {
        know: "Nêu được khái niệm peptide, liên kết peptide (-CO-NH-), protein đơn giản và phức tạp.",
        understand: "Trình bày tính chất hóa học của peptide/protein: phản ứng thủy phân trong môi trường acid/base, phản ứng màu biuret với Cu(OH)2.",
        apply: "Viết công thức cấu tạo thu gọn của chuỗi peptide, xác định số liên kết peptide và sản phẩm thủy phân hoàn toàn."
      }),
    ]
  },
  {
    topicName: "Chủ đề 4: Polymer và Vật liệu Polymer",
    units: [
      createEmptyUnit("Đại cương về Polymer", {
        know: "Nêu được khái niệm polymer, mắt xích, monomer, hệ số trùng hợp n, phân loại polymer theo nguồn gốc và phương pháp tổng hợp.",
        understand: "Phân biệt phản ứng trùng hợp (từ monomer có liên kết bội hoặc vòng kém bền) và phản ứng trùng ngưng (từ monomer có ít nhất 2 nhóm chức có khả năng phản ứng).",
        apply: "Viết công thức cấu tạo thu gọn của mắt xích polymer và phương trình điều chế PE, PVC, PS, PP, teflon, nilon-6,6."
      }),
      createEmptyUnit("Vật liệu Polymer (Chất dẻo, Tơ, Cao su, Keo dán)", {
        know: "Nêu được khái niệm chất dẻo, tơ tự nhiên/tổng hợp/bán tổng hợp, cao su thiên nhiên/buna, keo dán.",
        understand: "Trình bày tính chất cơ lý, cấu trúc mạng không gian (cao su lưu hóa, nhựa bakelite) và ứng dụng thực tiễn.",
        apply: "Viết công thức cấu tạo thu gọn và nhận diện monomer tương ứng tạo nên các loại vật liệu polymer phổ biến."
      }),
    ]
  }
];

export const allGradesChemistryData: { [key: string]: Topic[] } = {
    '10': grade10ChemistryData,
    '11': grade11ChemistryData,
    '12': grade12ChemistryData,
};

// ==========================================
// TOÁN HỌC (GDPT 2018: Lớp 10, Lớp 11, Lớp 12)
// ==========================================
const grade10MathData: Topic[] = [
  {
    topicName: "Chủ đề 1: Mệnh đề & Tập hợp",
    units: [
      createEmptyUnit("Mệnh đề toán học", {
        know: "Nhận biết được mệnh đề, mệnh đề phủ định, mệnh đề kéo theo, mệnh đề tương đương.",
        understand: "Sử dụng đúng các kí hiệu với mọi (∀), tồn tại (∃) trong các mệnh đề toán học.",
        apply: "Xét tính đúng sai của mệnh đề và thiết lập mệnh đề đảo."
      }),
      createEmptyUnit("Tập hợp và các phép toán trên tập hợp", {
        know: "Nhận biết các tập hợp số N, Z, Q, R và các tập con của R (khoảng, đoạn, nửa khoảng).",
        understand: "Biểu diễn tập hợp trên trục số và thực hiện các phép toán giao (∩), hợp (∪), hiệu (\\).",
        apply: "Giải quyết các bài toán thực tiễn liên quan đến tập hợp (sơ đồ Venn)."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Bất phương trình & Hệ bất phương trình bậc nhất hai ẩn",
    units: [
      createEmptyUnit("Bất phương trình bậc nhất hai ẩn", {
        know: "Nhận biết bất phương trình bậc nhất hai ẩn ax + by ≤ c.",
        understand: "Biểu diễn miền nghiệm của bất phương trình bậc nhất hai ẩn trên mặt phẳng tọa độ.",
        apply: "Xác định điểm thuộc hoặc không thuộc miền nghiệm của bất phương trình."
      }),
      createEmptyUnit("Hệ bất phương trình bậc nhất hai ẩn", {
        know: "Nhận biết hệ bất phương trình bậc nhất hai ẩn.",
        understand: "Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn trên mặt phẳng tọa độ.",
        apply: "Vận dụng vào bài toán quy hoạch tuyến tính tìm giá trị lớn nhất, nhỏ nhất của biểu thức F = ax + by trong kinh tế và đời sống."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Hàm số & Đồ thị",
    units: [
      createEmptyUnit("Hàm số và đồ thị", {
        know: "Nhận biết hàm số, tập xác định, tập giá trị của hàm số.",
        understand: "Xét tính đồng biến, nghịch biến của hàm số trên các khoảng xác định.",
        apply: "Tìm tập xác định và vẽ đồ thị của các hàm số cơ bản."
      }),
      createEmptyUnit("Hàm số bậc hai", {
        know: "Nhận biết dạng đồ thị parabol của hàm số bậc hai y = ax² + bx + c.",
        understand: "Xác định tọa độ đỉnh, trục đối xứng, khoảng đồng biến và nghịch biến.",
        apply: "Vận dụng tam thức bậc hai để giải bất phương trình bậc hai và bài toán thực tế (tối ưu hóa parabol, quỹ đạo chuyển động)."
      }),
    ]
  },
  {
    topicName: "Chủ đề 4: Hệ thức lượng trong tam giác & Vector",
    units: [
      createEmptyUnit("Hệ thức lượng trong tam giác", {
        know: "Phát biểu định lí cosin, định lí sin, các công thức tính diện tích tam giác.",
        understand: "Tính các cạnh, góc, bán kính đường tròn ngoại tiếp, nội tiếp và diện tích tam giác.",
        apply: "Giải tam giác và ứng dụng vào bài toán đo đạc thực địa (khoảng cách, chiều cao vật thể)."
      }),
      createEmptyUnit("Khái niệm Vector & Các phép toán vector", {
        know: "Nhận biết định nghĩa vector, hai vector cùng phương, cùng hướng, vector bằng nhau, vector-không.",
        understand: "Thực hiện phép cộng, trừ vector, nhân vector với một số, quy tắc ba điểm, quy tắc hình bình hành.",
        apply: "Tính tích vô hướng của hai vector ($\\vec{a} \\cdot \\vec{b}$), góc giữa hai vector và chứng minh hai vector vuông góc."
      }),
    ]
  },
  {
    topicName: "Chủ đề 5: Phương pháp tọa độ trong mặt phẳng Oxy",
    units: [
      createEmptyUnit("Tọa độ của vector và điểm", {
        know: "Nhận biết tọa độ điểm và tọa độ vector trên mặt phẳng Oxy.",
        understand: "Tính khoảng cách giữa hai điểm, tọa độ trung điểm đoạn thẳng, trọng tâm tam giác.",
        apply: "Tính độ dài vector và góc giữa hai vector trong mặt phẳng Oxy."
      }),
      createEmptyUnit("Phương trình đường thẳng và đường tròn", {
        know: "Viết phương trình tham số, phương trình tổng quát của đường thẳng; phương trình chính tắc của đường tròn.",
        understand: "Xét vị trí tương đối giữa hai đường thẳng, tính khoảng cách từ điểm đến đường thẳng.",
        apply: "Lập phương trình tiếp tuyến của đường tròn và bài toán giao điểm."
      }),
    ]
  }
];

const grade11MathData: Topic[] = [
  {
    topicName: "Chủ đề 1: Hàm số lượng giác & Phương trình lượng giác",
    units: [
      createEmptyUnit("Góc lượng giác & Giá trị lượng giác", {
        know: "Nhận biết khái niệm góc lượng giác, đơn vị radian, công thức lượng giác cơ bản, cộng, nhân đôi.",
        understand: "Rút gọn biểu thức lượng giác và tính giá trị lượng giác của các góc đặc biệt.",
        apply: "Vận dụng công thức biến đổi tích thành tổng, tổng thành tích để giải bài toán định lượng."
      }),
      createEmptyUnit("Hàm số lượng giác & Phương trình lượng giác cơ bản", {
        know: "Nhận biết tập xác định, tính tuần hoàn, chu kì của các hàm số sin, cos, tan, cot.",
        understand: "Giải phương trình lượng giác cơ bản $\\sin x = m, \\cos x = m, \\tan x = m$.",
        apply: "Giải phương trình lượng giác quy về bậc hai và ứng dụng mô hình hóa các hiện tượng tuần hoàn (sóng biển, dao động điều hòa)."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Dãy số, Cấp số cộng & Cấp số nhân",
    units: [
      createEmptyUnit("Dãy số", {
        know: "Nhận biết dãy số tăng, dãy số giảm, dãy số bị chặn.",
        understand: "Tìm số hạng tổng quát của dãy số xác định bởi công thức truy hồi đơn giản.",
        apply: "Chứng minh dãy số bị chặn và tính chất đơn điệu."
      }),
      createEmptyUnit("Cấp số cộng và Cấp số nhân", {
        know: "Nhận biết công thức số hạng tổng quát $u_n = u_1 + (n-1)d$ và $u_n = u_1 \\cdot q^{n-1}$.",
        understand: "Tính tổng n số hạng đầu tiên của cấp số cộng ($S_n = \\frac{n(u_1+u_n)}{2}$) và cấp số nhân.",
        apply: "Giải bài toán lãi kép, kế hoạch trả góp ngân hàng, bài toán tăng trưởng dân số."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Giới hạn & Hàm số liên tục",
    units: [
      createEmptyUnit("Giới hạn của dãy số và hàm số", {
        know: "Nhận biết khái niệm giới hạn hữu hạn, giới hạn vô cực của dãy số và hàm số.",
        understand: "Tính các giới hạn dạng vô định $\\frac{0}{0}, \\frac{\\infty}{\\infty}, \\infty - \\infty$.",
        apply: "Vận dụng định lí kẹp và quy tắc L'Hospital (hoặc liên hợp) để tính giới hạn phức tạp."
      }),
      createEmptyUnit("Hàm số liên tục", {
        know: "Nhận biết khái niệm hàm số liên tục tại một điểm và trên một khoảng.",
        understand: "Xét tính liên tục của các hàm số phân thức, hàm số chứa dấu giá trị tuyệt đối.",
        apply: "Ứng dụng định lí giá trị trung gian để chứng minh phương trình có nghiệm."
      }),
    ]
  },
  {
    topicName: "Chủ đề 4: Đạo hàm",
    units: [
      createEmptyUnit("Định nghĩa và Quy tắc tính đạo hàm", {
        know: "Nhận biết định nghĩa đạo hàm bằng giới hạn $f'(x_0) = \\lim_{x \\to x_0} \\frac{f(x)-f(x_0)}{x-x_0}$.",
        understand: "Vận dụng các quy tắc đạo hàm của tổng, hiệu, tích, thương và đạo hàm hàm hợp.",
        apply: "Tính đạo hàm của các hàm đa thức, lượng giác, phân thức hữu tỉ."
      }),
      createEmptyUnit("Ý nghĩa hình học & vật lí của đạo hàm", {
        know: "Viết phương trình tiếp tuyến của đồ thị hàm số tại một điểm $y = f'(x_0)(x-x_0) + y_0$.",
        understand: "Hiểu ý nghĩa vật lí của đạo hàm: vận tốc tức thời $v(t) = s'(t)$, gia tốc tức thời $a(t) = v'(t)$.",
        apply: "Giải bài toán tiếp tuyến đi qua điểm cho trước hoặc có hệ số góc song song/vuông góc với đường thẳng."
      }),
    ]
  },
  {
    topicName: "Chủ đề 5: Quan hệ song song & Vuông góc trong không gian",
    units: [
      createEmptyUnit("Đường thẳng và mặt phẳng song song", {
        know: "Nhận biết vị trí tương đối giữa đường thẳng và mặt phẳng, giữa hai mặt phẳng.",
        understand: "Chứng minh đường thẳng song song với mặt phẳng, hai mặt phẳng song song.",
        apply: "Xác định giao tuyến của hai mặt phẳng và thiết diện của hình chóp cắt bởi mặt phẳng."
      }),
      createEmptyUnit("Đường thẳng và mặt phẳng vuông góc", {
        know: "Nhận biết điều kiện đường thẳng vuông góc với mặt phẳng, định lí ba đường vuông góc.",
        understand: "Tính góc giữa đường thẳng và mặt phẳng, góc giữa hai mặt phẳng (góc nhị diện).",
        apply: "Tính khoảng cách từ điểm đến mặt phẳng, khoảng cách giữa hai đường thẳng chéo nhau."
      }),
    ]
  }
];

const grade12MathData: Topic[] = [
  {
    topicName: "Chủ đề 1: Ứng dụng đạo hàm để khảo sát & vẽ đồ thị hàm số",
    units: [
      createEmptyUnit("Tính đơn điệu và Cực trị của hàm số", {
        know: "Nhận biết điều kiện đủ để hàm số đồng biến, nghịch biến; định nghĩa điểm cực đại, cực tiểu.",
        understand: "Lập bảng biến thiên và xác định số điểm cực trị của hàm số đa thức, phân thức.",
        apply: "Tìm tham số m để hàm số đồng biến, nghịch biến hoặc có cực trị thỏa mãn điều kiện cho trước."
      }),
      createEmptyUnit("Giá trị lớn nhất, nhỏ nhất và Đường tiệm cận", {
        know: "Nhận biết định nghĩa GTLN, GTNN trên đoạn [a; b]; định nghĩa tiệm cận đứng, tiệm cận ngang, tiệm cận xiên.",
        understand: "Tìm GTLN, GTNN bằng đạo hàm; tìm phương trình các đường tiệm cận của đồ thị hàm số phân thức.",
        apply: "Giải bài toán tối ưu hóa trong thực tế (chi phí sản xuất nhỏ nhất, thể tích hình hộp lớn nhất)."
      }),
      createEmptyUnit("Khảo sát sự biến thiên và Vẽ đồ thị hàm số", {
        know: "Nhận dạng đồ thị hàm bậc ba $y = ax^3 + bx^2 + cx + d$, hàm phân thức bậc nhất trên bậc nhất $y = \\frac{ax+b}{cx+d}$, phân thức bậc hai trên bậc nhất.",
        understand: "Biện luận số nghiệm của phương trình dựa vào đồ thị hàm số.",
        apply: "Giải các bài toán tương giao đồ thị và bài toán chứa tham số vận dụng cao."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Tọa độ trong không gian Oxyz",
    units: [
      createEmptyUnit("Hệ tọa độ trong không gian & Vector", {
        know: "Nhận biết tọa độ điểm, vector, tích có hướng của hai vector $[\\vec{a}, \\vec{b}]$.",
        understand: "Tính tích vô hướng, độ dài vector, khoảng cách giữa hai điểm trong không gian Oxyz.",
        apply: "Vận dụng tích có hướng để tính diện tích tam giác và thể tích khối tứ diện."
      }),
      createEmptyUnit("Phương trình mặt phẳng và Đường thẳng", {
        know: "Nhận biết vector pháp tuyến của mặt phẳng, vector chỉ phương của đường thẳng.",
        understand: "Lập phương trình tổng quát của mặt phẳng, phương trình chính tắc và tham số của đường thẳng.",
        apply: "Tính khoảng cách từ điểm đến mặt phẳng, góc giữa hai đường thẳng, vị trí tương đối giữa đường thẳng và mặt phẳng."
      }),
      createEmptyUnit("Phương trình mặt cầu", {
        know: "Nhận biết phương trình chính tắc của mặt cầu $(x-a)^2 + (y-b)^2 + (z-c)^2 = R^2$.",
        understand: "Xác định tâm và bán kính mặt cầu; xét vị trí tương đối giữa mặt cầu và mặt phẳng.",
        apply: "Lập phương trình mặt phẳng tiếp xúc với mặt cầu và bài toán cực trị hình học Oxyz."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Nguyên hàm, Tích phân & Ứng dụng",
    units: [
      createEmptyUnit("Nguyên hàm và Bảng nguyên hàm cơ bản", {
        know: "Nhận biết định nghĩa nguyên hàm, các tính chất và bảng nguyên hàm cơ bản.",
        understand: "Tìm nguyên hàm bằng phương pháp đổi biến số và phương pháp từng phần $\\int u dv = uv - \\int v du$.",
        apply: "Tìm nguyên hàm của các hàm số lượng giác, mũ, phân thức hữu tỉ."
      }),
      createEmptyUnit("Tích phân", {
        know: "Nhận biết định nghĩa tích phân $\\int_a^b f(x)dx = F(b) - F(a)$ và các tính chất.",
        understand: "Tính tích phân bằng phương pháp đổi biến số và tích phân từng phần.",
        apply: "Tính tích phân của hàm hợp và hàm ẩn chứa đạo hàm."
      }),
      createEmptyUnit("Ứng dụng hình học của tích phân", {
        know: "Nhận biết công thức tính diện tích hình phẳng giới hạn bởi các đường cong $S = \\int_a^b |f(x)|dx$.",
        understand: "Tính thể tích khối tròn xoay khi quay hình phẳng quanh trục Ox $V = \\pi \\int_a^b f^2(x)dx$.",
        apply: "Tính thể tích vật thể thực tế (bình gốm, chi tiết máy, đập thủy điện, bồn chứa nước)."
      }),
    ]
  },
  {
    topicName: "Chủ đề 4: Thống kê & Xác suất có điều kiện",
    units: [
      createEmptyUnit("Xác suất có điều kiện", {
        know: "Nhận biết định nghĩa xác suất có điều kiện $P(A|B) = \\frac{P(A \\cap B)}{P(B)}$.",
        understand: "Tính xác suất của biến cố giao bằng công thức nhân xác suất.",
        apply: "Ứng dụng sơ đồ cây để giải quyết các bài toán xác suất trong y học (chẩn đoán bệnh) và kiểm định chất lượng."
      }),
      createEmptyUnit("Công thức xác suất toàn phần và Công thức Bayes", {
        know: "Phát biểu công thức xác suất toàn phần $P(A) = \\sum P(B_i)P(A|B_i)$.",
        understand: "Vận dụng công thức Bayes để tính xác suất hậu nghiệm $P(B_k|A) = \\frac{P(B_k)P(A|B_k)}{P(A)}$.",
        apply: "Giải các bài toán thực tiễn phức tạp về sàng lọc bệnh tật, phân loại email rác, độ tin cậy của hệ thống máy tính."
      }),
    ]
  }
];

export const allGradesMathData: { [key: string]: Topic[] } = {
  '10': grade10MathData,
  '11': grade11MathData,
  '12': grade12MathData,
};

// ==========================================
// VẬT LÍ (GDPT 2018: Lớp 10, Lớp 11, Lớp 12)
// ==========================================
const grade10PhysicsData: Topic[] = [
  {
    topicName: "Chủ đề 1: Động học chất điểm",
    units: [
      createEmptyUnit("Độ dịch chuyển và Vận tốc", {
        know: "Phân biệt được độ dịch chuyển và quãng đường đi được; tốc độ và vận tốc ($v = 10\\text{ m/s}$).",
        understand: "Vẽ và phân tích đồ thị độ dịch chuyển - thời gian (d - t).",
        apply: "Giải bài toán chuyển động thẳng đều và tính vận tốc trung bình nhiều giai đoạn."
      }),
      createEmptyUnit("Chuyển động biến đổi đều & Rơi tự do", {
        know: "Nêu được định nghĩa gia tốc ($a = 2\\text{ m/s}^2$), công thức vận tốc $v = v_0 + at$ và độ dịch chuyển $d = v_0 t + \\frac{1}{2}at^2$.",
        understand: "Giải thích đặc điểm của sự rơi tự do (gia tốc $g = 9.8\\text{ m/s}^2$).",
        apply: "Vận dụng công thức liên hệ $v^2 - v_0^2 = 2ad$ để tính quãng đường, thời gian hãm phanh, an toàn giao thông."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Động lực học chất điểm",
    units: [
      createEmptyUnit("Các định luật Newton", {
        know: "Phát biểu 3 định luật Newton; viết công thức định luật II Newton $\\vec{F} = m\\mathbf{a}$.",
        understand: "Phân tích các lực tác dụng lên vật (trọng lực $\\vec{P}$, phản lực $\\vec{N}$, lực kéo $\\vec{F}_k$).",
        apply: "Giải bài toán vật trượt trên mặt phẳng nghiêng có ma sát."
      }),
      createEmptyUnit("Các lực cơ học thường gặp", {
        know: "Nêu công thức tính độ lớn lực ma sát trượt $F_{mst} = \\mu N$, lực đàn hồi của lò xo theo định luật Hooke $F_{dh} = k|\\Delta l|$.",
        understand: "Giải thích vai trò của lực ma sát trong đời sống (ma sát có lợi và có hại).",
        apply: "Tính hệ số ma sát và độ dãn của lò xo khi treo vật đứng yên hoặc chuyển động có gia tốc."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Năng lượng, Công cơ học & Công suất",
    units: [
      createEmptyUnit("Công cơ học và Công suất", {
        know: "Nêu định nghĩa và công thức tính công $A = F \\cdot s \\cdot \\cos\\alpha$, đơn vị Joule (J); công suất $P = \\frac{A}{t}$, đơn vị Watt (W).",
        understand: "Phân biệt công phát động ($\\cos\\alpha > 0$) và công cản ($\\cos\\alpha < 0$).",
        apply: "Tính công của lực kéo và lực cản, công suất của động cơ xe khi leo dốc."
      }),
      createEmptyUnit("Động năng, Thế năng & Bảo toàn cơ năng", {
        know: "Nêu công thức động năng $W_d = \\frac{1}{2}mv^2$, thế năng trọng trường $W_t = mgh$.",
        understand: "Phát biểu định luật bảo toàn cơ năng trong trọng trường $W = W_d + W_t = \\text{const}$.",
        apply: "Tính vận tốc vật tại điểm rơi, độ cao cực đại của vật ném thẳng đứng hoặc chuyển động của con lắc đơn."
      }),
    ]
  },
  {
    topicName: "Chủ đề 4: Động lượng & Va chạm",
    units: [
      createEmptyUnit("Động lượng và Định luật bảo toàn động lượng", {
        know: "Nêu định nghĩa vector động lượng $\\vec{p} = m\\vec{v}$, đơn vị $\\text{kg}\\cdot\\text{m/s}$.",
        understand: "Phát biểu định luật bảo toàn động lượng cho hệ kín $\\sum \\vec{p}_{truoc} = \\sum \\vec{p}_{sau}$.",
        apply: "Giải bài toán súng giật khi bắn, chuyển động phản lực của tên lửa đẩy."
      }),
      createEmptyUnit("Các loại va chạm", {
        know: "Phân biệt va chạm đàn hồi (bảo toàn động năng) và va chạm mềm (dính vào nhau sau va chạm).",
        understand: "Viết phương trình bảo toàn động lượng cho va chạm mềm $m_1 v_1 = (m_1 + m_2)V$.",
        apply: "Tính nhiệt lượng tỏa ra trong va chạm mềm và đánh giá an toàn túi khí ô tô."
      }),
    ]
  }
];

const grade11PhysicsData: Topic[] = [
  {
    topicName: "Chủ đề 1: Dao động cơ",
    units: [
      createEmptyUnit("Dao động điều hòa", {
        know: "Nêu phương trình li độ $x = A\\cos(\\omega t + \\varphi)$, biên độ $A$, tần số góc $\\omega$, pha ban đầu $\\varphi$.",
        understand: "Biểu diễn đồ thị li độ, vận tốc $v = -\\omega A\\sin(\\omega t + \\varphi)$, gia tốc $a = -\\omega^2 x$.",
        apply: "Tính chu kì $T = \\frac{2\\pi}{\\omega}$, tần số $f = \\frac{1}{T}$ và xác định pha dao động tại thời điểm t."
      }),
      createEmptyUnit("Con lắc lò xo & Con lắc đơn", {
        know: "Nêu công thức chu kì con lắc lò xo $T = 2\\pi \\sqrt{\\frac{m}{k}}$ và con lắc đơn $T = 2\\pi \\sqrt{\\frac{l}{g}}$.",
        understand: "Phân tích sự chuyển hóa giữa động năng và thế năng $W = \\frac{1}{2}kA^2 = \\frac{1}{2}mv^2 + \\frac{1}{2}kx^2$.",
        apply: "Tính chu kì dao động tại các vĩ độ khác nhau và ứng dụng đồng hồ quả lắc."
      }),
      createEmptyUnit("Dao động tắt dần, Dao động cưỡng bức & Hiện tượng cộng hưởng", {
        know: "Nêu khái niệm dao động tắt dần, dao động duy trì, dao động cưỡng bức.",
        understand: "Giải thích điều kiện xảy ra hiện tượng cộng hưởng (tần số lực cưỡng bức bằng tần số riêng $f = f_0$).",
        apply: "Nêu các ứng dụng (bộ giảm xóc ô tô) và tác hại của cộng hưởng (sập cầu, nứt vỡ công trình)."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Sóng cơ & Sóng âm",
    units: [
      createEmptyUnit("Sóng cơ và Quá trình truyền sóng", {
        know: "Nêu định nghĩa sóng dọc, sóng ngang; bước sóng $\\lambda = v \\cdot T = \\frac{v}{f}$.",
        understand: "Viết phương trình sóng tại một điểm cách nguồn khoảng cách d: $u_M = A\\cos(\\omega t - \\frac{2\\pi d}{\\lambda})$.",
        apply: "Tính độ lệch pha giữa hai điểm trên cùng một phương truyền sóng $\\Delta \\varphi = \\frac{2\\pi d}{\\lambda}$."
      }),
      createEmptyUnit("Giao thoa sóng & Sóng dừng", {
        know: "Nêu điều kiện hai nguồn kết hợp; vị trí cực đại ($d_2 - d_1 = k\\lambda$) và cực tiểu ($d_2 - d_1 = (k+0.5)\\lambda$).",
        understand: "Giải thích sự hình thành sóng dừng với nút sóng và bụng sóng; khoảng cách giữa hai nút liên tiếp là $\\frac{\\lambda}{2}$.",
        apply: "Tính số cực đại, cực tiểu giao thoa trên đoạn thẳng nối hai nguồn."
      }),
      createEmptyUnit("Đặc trưng của sóng âm", {
        know: "Nêu các đặc trưng vật lí (tần số, cường độ âm I, mức cường độ âm $L = 10\\log\\frac{I}{I_0}\\text{ dB}$) và sinh lí (độ cao, độ to, âm sắc).",
        understand: "Phân biệt hạ âm ($f < 16\\text{ Hz}$), âm nghe được ($16\\text{ Hz} \\le f \\le 20000\\text{ Hz}$) và siêu âm ($f > 20000\\text{ Hz}$).",
        apply: "Tính mức cường độ âm khi thay đổi khoảng cách từ nguồn âm đến máy đo."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Điện trường",
    units: [
      createEmptyUnit("Lực tương tác tĩnh điện & Điện trường", {
        know: "Phát biểu định luật Coulomb $F = k \\frac{|q_1 q_2|}{\\varepsilon r^2}$; vector cường độ điện trường $\\vec{E} = \\frac{\\vec{F}}{q}$.",
        understand: "Vẽ đường sức điện trường của điện tích điểm dương, âm và điện trường đều giữa hai bản tụ điện.",
        apply: "Tính cường độ điện trường tổng hợp do nhiều điện tích điểm gây ra theo nguyên lí chồng chất."
      }),
      createEmptyUnit("Điện thế, Hiệu điện thế & Tụ điện", {
        know: "Nêu công thức liên hệ giữa hiệu điện thế và cường độ điện trường đều $U = E \\cdot d$.",
        understand: "Nêu định nghĩa điện dung của tụ điện $C = \\frac{Q}{U}$, đơn vị Farad (F); năng lượng điện trường $W = \\frac{1}{2}CU^2$.",
        apply: "Tính điện tích và hiệu điện thế khi ghép các tụ điện nối tiếp hoặc song song."
      }),
    ]
  }
];

const grade12PhysicsData: Topic[] = [
  {
    topicName: "Chủ đề 1: Vật lí nhiệt",
    units: [
      createEmptyUnit("Nhiệt độ & Thang nhiệt độ", {
        know: "Nêu khái niệm trạng thái cân bằng nhiệt, thang nhiệt độ Celsius ($^\\circ\\text{C}$) và thang nhiệt độ Kelvin (K): $T\\text{ (K)} = t\\text{ (}^\\circ\\text{C)} + 273.15$.",
        understand: "Giải thích sự truyền nhiệt dựa trên chuyển động nhiệt của các phân tử.",
        apply: "Chuyển đổi linh hoạt giữa các thang đo nhiệt độ."
      }),
      createEmptyUnit("Nhiệt lượng & Nhiệt dung riêng", {
        know: "Nêu công thức nhiệt lượng truyền khi thay đổi nhiệt độ $Q = mc\\Delta T$; nhiệt nóng chảy $Q = \\lambda m$; nhiệt hóa hơi $Q = L m$.",
        understand: "Thiết lập phương trình cân bằng nhiệt $Q_{toa} = Q_{thu}$.",
        apply: "Tính nhiệt dung riêng của kim loại bằng nhiệt lượng kế."
      }),
      createEmptyUnit("Định luật 1 Nhiệt động lực học", {
        know: "Phát biểu định luật 1: độ biến thiên nội năng $\\Delta U = A + Q$.",
        understand: "Quy ước dấu của công A và nhiệt lượng Q ($Q > 0$: nhận nhiệt; $A > 0$: nhận công).",
        apply: "Tính độ biến thiên nội năng của khối khí trong các quá trình đẳng áp, đẳng tích, đẳng nhiệt."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Khí lí tưởng",
    units: [
      createEmptyUnit("Mô hình động học phân tử chất khí", {
        know: "Nêu các giả thuyết của mô hình động học phân tử chất khí lí tưởng.",
        understand: "Giải thích áp suất chất khí tác dụng lên thành bình do va chạm của các phân tử khí.",
        apply: "Mô tả mối quan hệ giữa nhiệt độ tuyệt đối và động năng tịnh tiến trung bình của phân tử $\\bar{E}_d = \\frac{3}{2}kT$."
      }),
      createEmptyUnit("Các định luật chất khí & Phương trình trạng thái", {
        know: "Nêu định luật Boyle (đẳng nhiệt $p_1 V_1 = p_2 V_2$), định luật Charles (đẳng áp $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$).",
        understand: "Phương trình trạng thái khí lí tưởng $\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2}$ và phương trình Clapeyron - Mendeleev $pV = nRT$.",
        apply: "Tính thể tích khí ở điều kiện chuẩn, áp suất trong bình chứa khí nén hoặc săm lốp xe khi nhiệt độ thay đổi."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Từ trường & Cảm ứng điện từ",
    units: [
      createEmptyUnit("Từ trường & Lực từ", {
        know: "Nêu định nghĩa từ trường, vector cảm ứng từ $\\vec{B}$, quy tắc bàn tay phải và bàn tay trái.",
        understand: "Tính lực Lorentz tác dụng lên điện tích chuyển động trong từ trường $f = |q|vB\\sin\\alpha$.",
        apply: "Xác định quỹ đạo chuyển động tròn của electron trong từ trường đều."
      }),
      createEmptyUnit("Hiện tượng cảm ứng điện từ & Dòng điện xoay chiều", {
        know: "Nêu công thức từ thông $\\Phi = B \\cdot S \\cdot \\cos\\alpha$, đơn vị Weber (Wb); định luật Faraday về suất điện động cảm ứng $e_c = -\\frac{\\Delta \\Phi}{\\Delta t}$.",
        understand: "Giải thích nguyên tắc hoạt động của máy phát điện xoay chiều và máy biến áp $\\frac{U_1}{U_2} = \\frac{N_1}{N_2}$.",
        apply: "Tính hao phí điện năng trên đường dây truyền tải điện và các biện pháp giảm hao phí."
      }),
    ]
  },
  {
    topicName: "Chủ đề 4: Vật lí hạt nhân",
    units: [
      createEmptyUnit("Cấu tạo hạt nhân & Năng lượng liên kết", {
        know: "Nêu cấu tạo hạt nhân gồm proton và neutron, kí hiệu hạt nhân $_Z^A\\text{X}$.",
        understand: "Nêu công thức độ hụt khối $\\Delta m = [Z \\cdot m_p + (A-Z)m_n] - m_X$ và năng lượng liên kết $E_{lk} = \\Delta m \\cdot c^2$.",
        apply: "Tính năng lượng liên kết riêng $E_{lkr} = \\frac{E_{lk}}{A}$ và so sánh độ bền vững giữa các hạt nhân nguyên tử."
      }),
      createEmptyUnit("Phóng xạ & Phản ứng hạt nhân", {
        know: "Nêu các tia phóng xạ $\\alpha, \\beta^-, \\beta^+, \\gamma$ và định luật phóng xạ $N(t) = N_0 2^{-t/T}$.",
        understand: "Phân biệt phản ứng phân hạch và phản ứng nhiệt hạch (tổng hợp hạt nhân).",
        apply: "Tính tuổi của cổ vật bằng phương pháp đồng vị phóng xạ Carbon $^{14}\\text{C}$ và bài toán năng lượng tỏa ra trong phản ứng hạt nhân."
      }),
    ]
  }
];

export const allGradesPhysicsData: { [key: string]: Topic[] } = {
  '10': grade10PhysicsData,
  '11': grade11PhysicsData,
  '12': grade12PhysicsData,
};

// ==========================================
// SINH HỌC (GDPT 2018: Lớp 10, Lớp 11, Lớp 12)
// ==========================================
const grade10BiologyData: Topic[] = [
  {
    topicName: "Chủ đề 1: Sinh học tế bào",
    units: [
      createEmptyUnit("Các phân tử sinh học trong tế bào", {
        know: "Nêu vai trò của nước, carbohydrate, lipid, protein và nucleic acid (DNA, RNA).",
        understand: "Giải thích tính đa dạng và đặc thù của protein dựa trên cấu trúc bậc 1, 2, 3, 4.",
        apply: "Liên hệ chế độ dinh dưỡng hợp lí và bệnh thiếu hụt các chất hữu cơ."
      }),
      createEmptyUnit("Cấu trúc tế bào nhân sơ và nhân thực", {
        know: "Mô tả cấu trúc màng sinh chất, tế bào chất, ti thể, lục lạp, nhân tế bào.",
        understand: "So sánh sự khác biệt cấu tạo giữa tế bào nhân sơ (vi khuẩn) và nhân thực; tế bào thực vật và động vật.",
        apply: "Giải thích cơ chế vận chuyển thụ động (khuếch tán, thẩm thấu) và chủ động qua màng."
      }),
      createEmptyUnit("Chu kì tế bào & Phân bào", {
        know: "Nêu các pha của kì trung gian (G1, S, G2) và các kì phân bào Nguyên phân, Giảm phân.",
        understand: "Phân tích ý nghĩa di truyền của sự nhân đôi DNA ở pha S và tiếp hợp, trao đổi chéo ở giảm phân I.",
        apply: "Giải bài toán xác định số tế bào con, số NST ở từng kì của quá trình nguyên phân và giảm phân."
      }),
    ]
  }
];

const grade11BiologyData: Topic[] = [
  {
    topicName: "Chủ đề 1: Trao đổi chất & Chuyển hóa năng lượng",
    units: [
      createEmptyUnit("Quang hợp ở thực vật", {
        know: "Viết phương trình tổng quát của quang hợp: $6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\rightarrow \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 + 6\\text{H}_2\\text{O}$.",
        understand: "Phân biệt pha sáng và pha tối (chu trình Calvin) ở các nhóm thực vật C3, C4 và CAM.",
        apply: "Đề xuất các biện pháp kĩ thuật canh tác nhằm nâng cao năng suất cây trồng."
      }),
      createEmptyUnit("Hô hấp và Tuần hoàn ở động vật", {
        know: "Mô tả các hình thức hô hấp (qua bề mặt cơ thể, hệ thống ống khí, mang, phổi) và hệ tuần hoàn hở/kín.",
        understand: "Giải thích sự thay đổi huyết áp và vận tốc máu trong hệ mạch (động mạch, mao mạch, tĩnh mạch).",
        apply: "Phân tích nguyên nhân và biện pháp phòng ngừa các bệnh tim mạch (tăng huyết áp, xơ vữa động mạch)."
      }),
    ]
  }
];

const grade12BiologyData: Topic[] = [
  {
    topicName: "Chủ đề 1: Di truyền phân tử (DNA - RNA - Protein)",
    units: [
      createEmptyUnit("Cấu trúc và Chức năng của DNA và RNA", {
        know: "Nêu cấu trúc chuỗi xoắn kép DNA theo mô hình Watson - Crick, nguyên tắc bổ sung A-T, G-C; chiều chuỗi polynucleotide $5' \\rightarrow 3'$.",
        understand: "Viết trình tự nucleotide của chuỗi bổ sung hoặc phân tử mRNA tương ứng (ví dụ: $5'\\text{-AUG- }3'$).",
        apply: "Tính chiều dài phân tử DNA ($L = \\frac{N}{2} \\times 3.4\\text{ Å}$), số liên kết hydrogen ($H = 2A + 3G$), khối lượng phân tử."
      }),
      createEmptyUnit("Cơ chế Tái bản, Phiên mã & Dịch mã", {
        know: "Nêu vai trò của enzyme DNA polymerase, RNA polymerase, ribosome, tRNA mang amino acid.",
        understand: "Giải thích cơ chế tái bản bán bảo tồn và nửa gián đoạn (đoạn Okazaki).",
        apply: "Xác định số codon, số amino acid trong chuỗi polypeptide hoàn chỉnh sau khi dịch mã."
      }),
      createEmptyUnit("Đột biến gen & Điều hòa biểu hiện gen", {
        know: "Nêu các dạng đột biến điểm: thay thế, thêm, mất một cặp nucleotide; cấu trúc Operon Lac ở vi khuẩn E. coli.",
        understand: "Phân tích cơ chế đóng mở gen khi môi trường có hoặc không có lactose.",
        apply: "Dự đoán hậu quả của đột biến dịch khung đối với cấu trúc và hoạt tính của phân tử protein."
      }),
    ]
  },
  {
    topicName: "Chủ đề 2: Di truyền nhiễm sắc thể & Quy luật di truyền",
    units: [
      createEmptyUnit("Quy luật phân ly & Phân ly độc lập của Menđen", {
        know: "Phát biểu quy luật phân ly và phân ly độc lập; viết sơ đồ lai P, F1, F2.",
        understand: "Lập bảng khung Punnett biểu diễn tỉ lệ kiểu gen và kiểu hình ở đời con.",
        apply: "Tính tỉ lệ giao tử và tỉ lệ kiểu hình trong phép lai nhiều cặp gen phân ly độc lập."
      }),
      createEmptyUnit("Liên kết gen & Hoán vị gen", {
        know: "Nêu hiện tượng liên kết gen hoàn toàn và hoán vị gen do trao đổi chéo giữa 2 cromatit khác nguồn gốc.",
        understand: "Tính tần số hoán vị gen $f = \\frac{\\text{Số cá thể mang giao tử hoán vị}}{\\text{Tổng số cá thể}} \\times 100\\%$ ($f \\le 50\\%$).",
        apply: "Lập bản đồ di truyền và xác định khoảng cách giữa các gen trên cùng một NST (đơn vị cM)."
      }),
      createEmptyUnit("Di truyền liên kết giới tính & Phả hệ", {
        know: "Nhận biết cơ chế xác định giới tính và các bệnh di truyền liên kết với NST giới tính X (máu khó đông, mù màu).",
        understand: "Phân tích sơ đồ phả hệ gia đình để xác định tính trạng trội/lặn, gen nằm trên NST thường hay giới tính.",
        apply: "Tính xác suất sinh con mang bệnh hoặc mang kiểu gen cụ thể trong phả hệ."
      }),
    ]
  },
  {
    topicName: "Chủ đề 3: Di truyền học quần thể & Hardy-Weinberg",
    units: [
      createEmptyUnit("Cấu trúc di truyền của quần thể tự phối", {
        know: "Nêu xu hướng thay đổi tỉ lệ kiểu gen qua các thế hệ tự phối: tỉ lệ dị hợp giảm dần, đồng hợp tăng dần.",
        understand: "Viết công thức tỉ lệ dị hợp sau n thế hệ: $Aa_n = \\left(\\frac{1}{2}\\right)^n Aa_0$.",
        apply: "Giải thích hiện tượng thoái hóa giống do tự thụ phấn bắt buộc và giao phối gần."
      }),
      createEmptyUnit("Định luật trạng thái cân bằng di truyền Hardy - Weinberg", {
        know: "Viết phương trình trạng thái cân bằng Hardy - Weinberg: $p^2 + 2pq + q^2 = 1$ với $p + q = 1$.",
        understand: "Nêu các điều kiện nghiệm đúng của định luật (quần thể lớn, giao phối ngẫu nhiên, không đột biến, không chọn lọc, không di - nhập gen).",
        apply: "Tính tần số alen p(A), q(a) và tần số kiểu gen trong quần thể khi biết số cá thể có kiểu hình lặn."
      }),
    ]
  }
];

export const allGradesBiologyData: { [key: string]: Topic[] } = {
  '10': grade10BiologyData,
  '11': grade11BiologyData,
  '12': grade12BiologyData,
};

export const allCurricula = {
  tinhoc: allGradesData,
  toanhoc: allGradesMathData,
  vatli: allGradesPhysicsData,
  hoahoc: allGradesChemistryData,
  sinhhoc: allGradesBiologyData,
};
