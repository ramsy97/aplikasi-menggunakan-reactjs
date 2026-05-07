import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

const initialProducts = [
  { id: 1, name: 'Nasi Goreng', price: 18000, category: 'Makanan', image: '🍛' },
  { id: 2, name: 'Mie Ayam', price: 15000, category: 'Makanan', image: '🍜' },
  { id: 3, name: 'Ayam Geprek', price: 22000, category: 'Makanan', image: '🍗' },
  { id: 4, name: 'Soto Ayam', price: 20000, category: 'Makanan', image: '🍲' },
  { id: 5, name: 'Bakso', price: 17000, category: 'Makanan', image: '🥟' },
  { id: 6, name: 'Nasi Campur', price: 25000, category: 'Makanan', image: '🍚' },
  { id: 7, name: 'Es Teh', price: 6000, category: 'Minuman', image: '🧊🍵' },
  { id: 8, name: 'Kopi', price: 8000, category: 'Minuman', image: '☕' },
  { id: 9, name: 'Jus Alpukat', price: 17000, category: 'Minuman', image: '🥑🍹' },
  { id: 10, name: 'Jus Jeruk', price: 14000, category: 'Minuman', image: '🍊🍹' },
  { id: 11, name: 'Es Kopi Susu', price: 18000, category: 'Minuman', image: '🥛☕' },
];

const categories = ['All', 'Makanan', 'Minuman'];

function currency(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(value);
}

function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [products, setProducts] = useState(initialProducts);
  const [cart, setCart] = useState([]);
  const [payment, setPayment] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [menuName, setMenuName] = useState('');
  const [menuPrice, setMenuPrice] = useState('');
  const [menuCategory, setMenuCategory] = useState('Makanan');
  const [menuImage, setMenuImage] = useState('🍽️');
  const [activeTab, setActiveTab] = useState('menu');
  const [sales, setSales] = useState([]);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [transactionSuccess, setTransactionSuccess] = useState(false);

  const filteredProducts = useMemo(
    () =>
      products.filter((product) => {
        const categoryMatch = selectedCategory === 'All' || product.category === selectedCategory;
        const searchMatch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
        return categoryMatch && searchMatch;
      }),
    [products, selectedCategory, searchTerm]
  );

  const addProduct = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...current, { ...product, quantity: 1 }];
    });
  };

  const addMenuItem = () => {
    const price = Number(menuPrice);
    if (!menuName.trim() || !price || !menuCategory.trim()) {
      return;
    }
    const newItem = {
      id: Date.now(),
      name: menuName.trim(),
      price,
      category: menuCategory,
      image: menuImage.trim() || '🍽️',
    };
    setProducts((current) => [newItem, ...current]);
    setMenuName('');
    setMenuPrice('');
    setMenuCategory('Makanan');
    setMenuImage('🍽️');
    setSelectedCategory('All');
  };

  const deleteMenuItem = (id) => {
    setProducts((current) => current.filter((product) => product.id !== id));
    setCart((current) => current.filter((item) => item.id !== id));
  };

  const updateQuantity = (id, delta) => {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id ? { ...item, quantity: Math.max(item.quantity + delta, 0) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (id) => {
    setCart((current) => current.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setPayment('');
  };

  const completeTransaction = () => {
    if (!cart.length || payment === '' || change < 0) {
      return;
    }

    const dateIso = new Date().toISOString();
    const transaction = {
      id: Date.now(),
      date: formatDateTime(dateIso),
      dateIso,
      items: cart,
      total,
      payment,
      change,
      itemCount: totalItems,
    };

    setSales((current) => [transaction, ...current]);
    setLastReceipt(transaction);
    clearCart();
    setTransactionSuccess(true);

    // Auto reset after 3 seconds
    setTimeout(() => {
      setTransactionSuccess(false);
      setActiveTab('menu');
    }, 3000);
  };

  const downloadReceiptPDF = (receipt) => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 40;
    let y = 60;

    doc.setFontSize(18);
    doc.text('Struk Pembayaran', margin, y);
    y += 28;

    doc.setFontSize(10);
    doc.text(`Tanggal: ${receipt.date}`, margin, y);
    y += 24;

    doc.setFontSize(12);
    receipt.items.forEach((item) => {
      doc.text(`${item.name} x${item.quantity}`, margin, y);
      doc.text(`${currency(item.price * item.quantity)}`, 420, y, { align: 'right' });
      y += 20;
    });

    y += 10;
    doc.setDrawColor(210);
    doc.setLineWidth(0.5);
    doc.line(margin, y, 560, y);
    y += 18;

    doc.setFontSize(12);
    doc.text('Total:', margin, y);
    doc.text(`${currency(receipt.total)}`, 420, y, { align: 'right' });
    y += 18;
    doc.text('Bayar:', margin, y);
    doc.text(`${currency(receipt.payment)}`, 420, y, { align: 'right' });
    y += 18;
    doc.text('Kembali:', margin, y);
    doc.text(`${currency(receipt.change)}`, 420, y, { align: 'right' });
    y += 36;

    doc.setFontSize(10);
    doc.text('Terima kasih atas transaksi Anda.', margin, y);

    doc.save(`struk-${receipt.id}.pdf`);
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalUnique = cart.length;
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const change = payment ? payment - total : 0;
  const paymentStatus = payment === '' ? 'Masukkan jumlah pembayaran' : change >= 0 ? 'Pembayaran cukup' : 'Kurang ' + currency(Math.abs(change));
  const currentReceiptReady = cart.length > 0 && payment !== '' && change >= 0;
  const receiptData = lastReceipt || (currentReceiptReady ? {
    date: formatDateTime(new Date().toISOString()),
    items: cart,
    total,
    payment,
    change,
  } : null);

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      if (!reportStartDate && !reportEndDate) return true;
      const saleDate = new Date(sale.dateIso);
      const startDate = reportStartDate ? new Date(reportStartDate) : null;
      const endDate = reportEndDate ? new Date(reportEndDate) : null;
      if (startDate && saleDate < startDate) return false;
      if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        if (saleDate > endOfDay) return false;
      }
      return true;
    });
  }, [sales, reportStartDate, reportEndDate]);

  const report = {
    totalOrders: filteredSales.length,
    totalItemsSold: filteredSales.reduce((sum, sale) => sum + sale.itemCount, 0),
    totalRevenue: filteredSales.reduce((sum, sale) => sum + sale.total, 0),
  };

  const downloadReportExcel = () => {
    const summaryRows = [
      ['Laporan Penjualan'],
      [],
      ['Periode', reportStartDate || 'Semua', '', '', '', ''],
      ['Total Transaksi', report.totalOrders, '', '', '', ''],
      ['Total Item Terjual', report.totalItemsSold, '', '', '', ''],
      ['Total Pendapatan', report.totalRevenue, '', '', '', ''],
      [],
      ['Detail Transaksi'],
      [],
    ];

    const transactionHeader = ['No', 'Tanggal', 'Jumlah Item', 'Total', 'Bayar', 'Kembali'];
    const transactionRows = [transactionHeader];

    if (filteredSales.length === 0) {
      transactionRows.push(['Tidak ada transaksi dalam periode yang dipilih']);
    } else {
      filteredSales.forEach((sale, index) => {
        transactionRows.push([
          index + 1,
          sale.date,
          sale.itemCount,
          sale.total,
          sale.payment,
          sale.change,
        ]);
      });
    }

    const detailRows = [[], ['Detail Item per Transaksi'], []];

    if (filteredSales.length === 0) {
      detailRows.push(['Belum ada transaksi yang tercatat']);
    } else {
      filteredSales.forEach((sale, index) => {
        detailRows.push([`Transaksi ${index + 1} - ${sale.date}`]);
        detailRows.push(['Nama Item', 'Jumlah', 'Harga Satuan', 'Total']);

        sale.items.forEach((item) => {
          detailRows.push([
            item.name,
            item.quantity,
            item.price,
            item.price * item.quantity,
          ]);
        });

        detailRows.push([]);
      });
    }

    const aoa = [...summaryRows, ...transactionRows, ...detailRows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);

    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
      { s: { r: 7, c: 0 }, e: { r: 7, c: 5 } },
    ];

    ws['!cols'] = [
      { wch: 18 },
      { wch: 26 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
    ];

    const range = XLSX.utils.decode_range(ws['!ref']);
    const borderStyle = {
      top: { style: 'thin', color: { rgb: 'FFB3B3B3' } },
      bottom: { style: 'thin', color: { rgb: 'FFB3B3B3' } },
      left: { style: 'thin', color: { rgb: 'FFB3B3B3' } },
      right: { style: 'thin', color: { rgb: 'FFB3B3B3' } },
    };

    for (let row = range.s.r; row <= range.e.r; row += 1) {
      for (let col = range.s.c; col <= range.e.c; col += 1) {
        const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
        const cell = ws[cellAddress];
        if (!cell) continue;

        cell.s = cell.s || {};
        cell.s.border = borderStyle;
        cell.s.alignment = {
          vertical: 'center',
          horizontal: row === 0 || row === summaryRows.length ? 'center' : 'left',
          wrapText: true,
        };

        if (row === 0 || row === summaryRows.length) {
          cell.s.font = { bold: true, sz: row === 0 ? 14 : 11 };
          cell.s.fill = { fgColor: { rgb: 'FFF8FAFC' } };
        }

        if (row > summaryRows.length && row <= summaryRows.length + transactionRows.length - 1) {
          if (row === summaryRows.length) {
            cell.s.font = { bold: true };
          }
        }

        const isNumericColumn = col === 2 || col === 3 || col === 4 || col === 5;
        if (isNumericColumn && typeof cell.v === 'number') {
          cell.t = 'n';
          cell.z = '#,##0';
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan Penjualan');

    const filename = `laporan-penjualan-${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, filename);
  };

  return (
    <div className="app-shell">
      <header>
        <h1>Kasir</h1>
        <p>Kasir sederhana dengan filter menu, kuantitas, dan ringkasan pesanan.</p>
      </header>

      <nav className="navbar">
        <button type="button" className={activeTab === 'menu' ? 'active' : ''} onClick={() => setActiveTab('menu')}>
          Menu
        </button>
        <button type="button" className={activeTab === 'cart' ? 'active' : ''} onClick={() => setActiveTab('cart')}>
          Keranjang
        </button>
        <button type="button" className={activeTab === 'report' ? 'active' : ''} onClick={() => setActiveTab('report')}>
          Laporan
        </button>
      </nav>

      {transactionSuccess && (
        <div className="success-notification">
          <div className="success-content">
            <span className="success-icon">✅</span>
            <div>
              <h3>Transaksi Berhasil!</h3>
              <p>Pembayaran telah diproses. Akan kembali ke menu dalam 3 detik...</p>
            </div>
            <button className="success-close" onClick={() => {
              setTransactionSuccess(false);
              setActiveTab('menu');
            }}>
              ✕
            </button>
          </div>
        </div>
      )}

      <section className="tab-panel">
        {activeTab === 'menu' && (
          <div className="panel products">
            <div className="panel-header">
              <div>
                <h2>Menu</h2>
                <p className="subtitle">Pilih menu dan tambahkan ke keranjang.</p>
              </div>
              <button className="secondary" onClick={() => setSearchTerm('')}>
                Reset filter
              </button>
            </div>

            <div className="filters">
              <div className="category-group">
                {categories.map((category) => (
                  <button
                    key={category}
                    className={selectedCategory === category ? 'active' : ''}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari menu..."
              />
            </div>

            <div className="menu-manager">
              <div className="menu-manager-header">
                <h3>Kelola Menu</h3>
                <p>Tambahkan atau hapus menu makanan dan minuman secara langsung.</p>
              </div>
              <div className="menu-manager-form">
                <input
                  type="text"
                  value={menuName}
                  onChange={(e) => setMenuName(e.target.value)}
                  placeholder="Nama menu"
                />
                <input
                  type="number"
                  min="0"
                  value={menuPrice}
                  onChange={(e) => setMenuPrice(e.target.value)}
                  placeholder="Harga"
                />
                <select value={menuCategory} onChange={(e) => setMenuCategory(e.target.value)}>
                  <option value="Makanan">Makanan</option>
                  <option value="Minuman">Minuman</option>
                </select>
                <input
                  type="text"
                  value={menuImage}
                  onChange={(e) => setMenuImage(e.target.value)}
                  placeholder="Emoji / ikon (misal 🍛 atau ☕)"
                />
                <button className="secondary" type="button" onClick={addMenuItem}>
                  Tambah Menu
                </button>
              </div>
            </div>

            <div className="product-list">
              {filteredProducts.map((product) => {
                const cartItem = cart.find((item) => item.id === product.id);
                const quantity = cartItem ? cartItem.quantity : 0;
                const isAdded = quantity > 0;
                return (
                  <div
                    key={product.id}
                    className={`product-card ${isAdded ? 'added' : ''}`}
                    onClick={() => addProduct(product)}
                  >
                    <div className="product-image">
                      {product.image}
                    </div>
                    <div className="product-card-info">
                      <div>
                        <span className="product-name">
                          {product.name}
                          {quantity > 0 && <span className="product-counter">({quantity})</span>}
                        </span>
                        <small>{product.category}</small>
                      </div>
                      <strong>{currency(product.price)}</strong>
                    </div>
                    <button
                      className="remove-menu"
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMenuItem(product.id);
                      }}
                    >
                      Hapus
                    </button>
                  </div>
                );
              })}
              {filteredProducts.length === 0 && <p className="empty">Tidak ada menu yang cocok.</p>}
            </div>
          </div>
        )}

        {activeTab === 'cart' && (
          <div className="panel cart">
            <div className="panel-header">
              <div>
                <h2>Keranjang</h2>
                <p className="subtitle">{totalItems} item dalam {totalUnique} jenis.</p>
              </div>
              <button className="danger" disabled={!cart.length} onClick={clearCart}>
                Bersihkan
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty">Keranjang kosong. Tambahkan menu dari bagian kiri.</p>
            ) : (
              <ul>
                {cart.map((item) => (
                  <li key={item.id}>
                    <div>
                      <span className="item-name">{item.name}</span>
                      <small>{currency(item.price)} x {item.quantity}</small>
                    </div>
                    <div className="item-actions">
                      <div className="quantity-controls">
                        <button onClick={() => updateQuantity(item.id, -1)}>-</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                      </div>
                      <div className="item-right">
                        <strong>{currency(item.price * item.quantity)}</strong>
                        <button className="remove" onClick={() => removeItem(item.id)}>
                          Hapus
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="summary">
              <div className="summary-row">
                <span>Total pesanan</span>
                <strong>{currency(total)}</strong>
              </div>
              <label className="payment-field">
                <span>Bayar</span>
                <input
                  type="number"
                  min="0"
                  value={payment}
                  onChange={(e) => setPayment(Number(e.target.value))}
                  placeholder="Masukkan jumlah"
                />
              </label>
              <div className="summary-row">
                <span>Kembali</span>
                <strong>{payment ? currency(change) : currency(0)}</strong>
              </div>
              <div className="summary-actions">
                <button className="primary" disabled={!currentReceiptReady} onClick={completeTransaction}>
                  Selesaikan Transaksi
                </button>
              </div>
              <div className={`payment-status ${change < 0 ? 'negative' : 'positive'}`}>
                {paymentStatus}
              </div>
            </div>

            {receiptData && (
              <div className="receipt-panel">
                <div className="receipt-header">
                  <h3>Struk Pembayaran</h3>
                  <span>{receiptData.date}</span>
                </div>
                <div className="receipt-body">
                  <table className="receipt-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Jumlah</th>
                        <th>Harga</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {receiptData.items.map((item) => (
                        <tr key={`${item.id}-${item.quantity}`}>
                          <td>{item.name}</td>
                          <td className="text-center">{item.quantity}</td>
                          <td className="text-right">{currency(item.price)}</td>
                          <td className="text-right">{currency(item.price * item.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="receipt-summary">
                    <div className="summary-row">
                      <span>Total:</span>
                      <strong>{currency(receiptData.total)}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Bayar:</span>
                      <strong>{currency(receiptData.payment)}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Kembali:</span>
                      <strong>{currency(receiptData.change)}</strong>
                    </div>
                  </div>
                  <div className="receipt-actions">
                    <button className="secondary" onClick={() => downloadReceiptPDF(receiptData)}>
                      Download PDF
                    </button>
                  </div>
                  <p className="receipt-note">Terima kasih atas transaksi Anda.</p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {activeTab === 'report' && (
        <section className="report-grid">
          <div className="panel sales-report">
            <div className="panel-header">
              <div>
                <h2>Laporan Penjualan</h2>
                <p className="subtitle">Ringkasan transaksi yang sudah selesai.</p>
              </div>
            </div>
            <div className="report-header-actions">
              <div className="report-filters">
                <label>
                  <span>Dari</span>
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={(e) => setReportStartDate(e.target.value)}
                  />
                </label>
                <label>
                  <span>Sampai</span>
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={(e) => setReportEndDate(e.target.value)}
                  />
                </label>
              </div>
              <div className="report-actions">
                <button className="secondary" onClick={() => {
                  setReportStartDate('');
                  setReportEndDate('');
                }}>
                  Reset filter
                </button>
                <button className="primary" onClick={downloadReportExcel}>
                  Download Excel
                </button>
              </div>
            </div>
            <div className="sales-summary">
              <div>
                <span>Jumlah transaksi</span>
                <strong>{report.totalOrders}</strong>
              </div>
              <div>
                <span>Total item terjual</span>
                <strong>{report.totalItemsSold}</strong>
              </div>
              <div>
                <span>Total pendapatan</span>
                <strong>{currency(report.totalRevenue)}</strong>
              </div>
            </div>

            {sales.length === 0 ? (
              <p className="empty">Belum ada transaksi yang diselesaikan.</p>
            ) : (
              <div className="sales-table-wrapper">
                <table className="sales-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Tanggal</th>
                      <th>Jumlah Item</th>
                      <th>Rincian Barang</th>
                      <th>Total</th>
                      <th>Bayar</th>
                      <th>Kembali</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((sale, index) => (
                      <tr key={sale.id}>
                        <td>{index + 1}</td>
                        <td>{sale.date}</td>
                        <td>{sale.itemCount}</td>
                        <td>
                          {sale.items.map((item) => (
                            <div key={`${item.id}-${item.quantity}`} className="sale-item-row">
                              <span>{item.name}</span>
                              <small>{item.quantity} x {currency(item.price)}</small>
                            </div>
                          ))}
                        </td>
                        <td>{currency(sale.total)}</td>
                        <td>{currency(sale.payment)}</td>
                        <td>{currency(sale.change)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
